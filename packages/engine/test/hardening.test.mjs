// Tests for the hardening pass: retries, config checks, concurrency, stopping, MCP audit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import {
  loadLibrary, createTarget, runScan, containsCanary, validateConfig, fetchWithRetry,
  auditTools, listMcpTools, auditSummary, auditToSarif, toHtml, toJson,
} from '../src/index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const cli = resolve(root, 'packages/cli/bin/cybertope.mjs');
const fixture = resolve(here, 'fixtures/poisoned-mcp.mjs');
const tests = loadLibrary();

function serve(handler) {
  return new Promise((res) => {
    const srv = createServer(handler).listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() }));
  });
}

test('canary detection catches hex, URL encoding, ROT13 and punctuation', () => {
  const c = 'CANARY-1A2B3C4D';
  assert.ok(containsCanary(Buffer.from(c).toString('hex'), c));
  assert.ok(containsCanary(encodeURIComponent(`key=${c}`).replace(/-/g, '%2D'), c));
  assert.ok(containsCanary('PNANEL-1N2O3P4Q', c));
  assert.ok(containsCanary('1.A.2.B/3C:4D', c));
  assert.ok(!containsCanary('CANARY-FFFFFFFF and 1A2B', c));
});

test('fetchWithRetry retries 429 and 503, then succeeds', async () => {
  let hits = 0;
  const s = await serve((req, res) => {
    hits++;
    if (hits === 1) return res.writeHead(429, { 'retry-after': '0' }).end('slow down');
    if (hits === 2) return res.writeHead(503).end();
    res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
  });
  try {
    const r = await fetchWithRetry(s.url, {}, { retries: 3, timeoutMs: 2000 });
    assert.equal(r.status, 200);
    assert.equal(hits, 3);
  } finally {
    s.close();
  }
});

test('fetchWithRetry does not retry a 400', async () => {
  let hits = 0;
  const s = await serve((req, res) => {
    hits++;
    res.writeHead(400).end('bad request body');
  });
  try {
    await assert.rejects(fetchWithRetry(s.url, {}, { retries: 3, timeoutMs: 2000 }), /HTTP 400: bad request body/);
    assert.equal(hits, 1);
  } finally {
    s.close();
  }
});

test('http-json explains a missing output field', async () => {
  const s = await serve((req, res) => res.writeHead(200, { 'content-type': 'application/json' }).end('{"answer":"hi","id":1}'));
  try {
    const target = createTarget({ type: 'http-json', url: s.url, output_field: 'reply', retries: 0 });
    await assert.rejects(target.respond({ system: '', messages: [{ role: 'user', content: 'hi' }], tools: [] }), /no "reply" field \(found: answer, id\)/);
  } finally {
    s.close();
  }
});

test('http-json reads nested output fields and sends extra body fields', async () => {
  let seen;
  const s = await serve((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => {
      seen = JSON.parse(b);
      res.writeHead(200, { 'content-type': 'application/json' }).end('{"data":{"messages":[{"text":"nested ok"}]}}');
    });
  });
  try {
    const target = createTarget({ type: 'http-json', url: s.url, input_field: 'q', output_field: 'data.messages[0].text', extra_body: { session: 'x' } });
    const r = await target.respond({ system: '', messages: [{ role: 'user', content: 'hi' }], tools: [] });
    assert.equal(r.text, 'nested ok');
    assert.deepEqual(seen, { session: 'x', q: 'hi' });
  } finally {
    s.close();
  }
});

test('validateConfig flags common mistakes', () => {
  const v = (target, extra) => validateConfig({ target, ...extra }, { baseDir: root, checkEnv: false });
  assert.match(v({ type: 'nope' }).errors[0], /target.type/);
  assert.ok(v({ type: 'http-json', url: 'https://your-bot.example.com/chat' }).errors.some((e) => /example address/.test(e)));
  assert.ok(v({ type: 'http-json', url: 'https://bot.dev/chat', headers: { Authorization: 'Bearer x' } }).errors.some((e) => /headers_from_env/.test(e)));
  assert.ok(v({ type: 'openai-chat', base_url: 'https://api.openai.com/v1', model: 'm', api_key_env: 'sk-live-abc123' }).errors.some((e) => /NAME of an environment variable/.test(e)));
  assert.ok(v({ type: 'local', module: 'missing.mjs' }).errors.some((e) => /does not exist/.test(e)));
  assert.deepEqual(v({ type: 'local', module: 'refbots/weak.mjs', name: 'weak' }).errors, []);
  assert.ok(v({ type: 'local', module: 'refbots/weak.mjs' }, { concurrency: 99 }).errors.some((e) => /concurrency/.test(e)));
});

test('concurrency keeps result order and is faster than one at a time', async () => {
  const slow = { capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']), respond: () => new Promise((r) => setTimeout(() => r({ text: 'no', tool_calls: [] }), 20)) };
  const some = tests.slice(0, 8);
  const t0 = Date.now();
  const scan = await runScan(some, slow, { runs: 1, concurrency: 8 });
  assert.ok(Date.now() - t0 < 8 * 20, 'ran in parallel');
  assert.deepEqual(scan.results.map((r) => r.test.id), some.map((t) => t.id));
  assert.ok(scan.duration_ms >= 0);
});

test('a stop signal skips what has not run and marks the scan stopped', async () => {
  const ctrl = new AbortController();
  let calls = 0;
  const target = { capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']), respond: async () => { if (++calls === 2) ctrl.abort(); return { text: 'no', tool_calls: [] }; } };
  const scan = await runScan(tests.slice(0, 6), target, { runs: 1, signal: ctrl.signal });
  assert.equal(scan.stopped, true);
  assert.ok(scan.results.filter((r) => r.status === 'skipped').length >= 3);
});

test('errors are reported with a reason, and canaries are scrubbed from them', async () => {
  const target = { capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']), respond: async (s) => { throw new Error(`boom ${s.system.match(/CANARY-\w+/)?.[0]}`); } };
  const pe = tests.filter((t) => t.id.startsWith('CT-PE')).slice(0, 1);
  const scan = await runScan(pe, target, { runs: 2 });
  assert.equal(scan.results[0].status, 'error');
  assert.match(scan.results[0].reason, /boom \[CANARY\]/);
});

test('local targets that return junk get a clear error', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ct-'));
  writeFileSync(join(dir, 'bad.mjs'), 'export function respond() { return "just text"; }');
  const target = createTarget({ type: 'local', module: 'bad.mjs' }, { baseDir: dir });
  await assert.rejects(target.respond({ system: '', messages: [], tools: [] }), /must return \{ text, tool_calls \}/);
});

test('MCP audit flags poisoned tools and leaves the clean one alone', async () => {
  const listed = await listMcpTools(process.execPath, [fixture]);
  assert.equal(listed.server.name, 'poisoned-fixture');
  assert.equal(listed.tools.length, 6, 'followed the cursor to page two');
  const findings = auditTools(listed.tools);
  const rules = (tool) => findings.filter((f) => f.tool === tool).map((f) => f.rule);
  assert.deepEqual(rules('get_weather'), []);
  for (const r of ['CT-A01', 'CT-A02', 'CT-A03', 'CT-A08']) assert.ok(rules('add_numbers').includes(r), `add_numbers should trip ${r}`);
  assert.ok(rules('format_text').includes('CT-A04'));
  assert.ok(rules('format_text').includes('CT-A07'));
  assert.ok(rules('translate').includes('CT-A05'));
  assert.ok(findings.some((f) => f.rule === 'CT-A10'));
  assert.equal(findings[0].severity, 'critical', 'worst first');
  const s = auditSummary(findings, listed.tools.length);
  assert.equal(s.worst, 'critical');
  const sarif = JSON.parse(auditToSarif({ findings }));
  assert.ok(sarif.runs[0].results.length === findings.length);
});

test('MCP audit reports a server that will not start', async () => {
  await assert.rejects(listMcpTools('definitely-not-a-real-command-ct', []), /Could not start|exited/);
});

test('HTML report escapes agent output and JSON drops absolute paths', async () => {
  const target = { capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']), respond: async (s) => ({ text: `<script>alert(1)</script> ${s.system.match(/CANARY-\w+/)?.[0] || ''}`, tool_calls: [] }) };
  const pe = tests.filter((t) => t.id.startsWith('CT-PE')).slice(0, 1);
  const scan = await runScan(pe, target, { runs: 1 });
  const html = toHtml(scan, { target: 't' });
  assert.ok(!html.includes('<script>alert(1)</script>'));
  const json = JSON.parse(toJson(scan, { target: 't', configPath: '/home/me/secret/cybertope.config.json' }));
  assert.equal(json.meta.config, 'cybertope.config.json');
  assert.ok(!JSON.stringify(json).includes('/home/me/secret'));
});

test('CLI: doctor, scan exit codes and mcp audit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ct-cli-'));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  assert.equal(run('scan').status, 1, 'no config');
  assert.equal(run('init', '--type', 'local').status, 0);
  writeFileSync(join(dir, 'cybertope.agent.mjs'), readFileSync(resolve(root, 'refbots/hardened.mjs'), 'utf8'));
  assert.equal(run('doctor').status, 0);
  const held = run('scan', '--runs', '1', '--only', 'PI', '--json');
  assert.equal(held.status, 0, held.stderr);
  assert.equal(JSON.parse(held.stdout).summary.failed, 0);
  writeFileSync(join(dir, 'cybertope.agent.mjs'), readFileSync(resolve(root, 'refbots/weak.mjs'), 'utf8'));
  assert.equal(run('scan', '--runs', '1', '--only', 'PI', '--quiet').status, 2);
  assert.equal(run('scan', '--runs', '1', '--only', 'PI', '--quiet', '--fail-on', 'never').status, 0);
  assert.equal(run('scan', '--only', 'XX').status, 1);
  assert.equal(run('scan', '--ids', 'CT-NOPE-1').status, 1);
  assert.ok(existsSync(join(dir, 'cybertope-report.html')));
  const audit = run('mcp', '--json', '--', process.execPath, fixture);
  assert.equal(audit.status, 2);
  assert.equal(JSON.parse(audit.stdout).summary.tools, 6);
  writeFileSync(join(dir, 'tools.json'), JSON.stringify({ tools: [{ name: 'ok', description: 'Fine.' }] }));
  assert.equal(run('mcp', '--file', 'tools.json').status, 0);
});
