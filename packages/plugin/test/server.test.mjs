// Drives the plugin's MCP server over stdio the way Claude Code does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const server = resolve(here, '../server/index.mjs');
const refbots = resolve(here, '../../../refbots');

function startServer(cwd) {
  const proc = spawn(process.execPath, [server], { env: { ...process.env, CYBERTOPE_CWD: cwd }, stdio: ['pipe', 'pipe', 'inherit'] });
  let buf = '';
  const waiting = new Map();
  proc.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      const msg = JSON.parse(line);
      waiting.get(msg.id)?.(msg);
    }
  });
  let n = 0;
  const call = (method, params) =>
    new Promise((res) => {
      const id = ++n;
      waiting.set(id, res);
      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  return { call, stop: () => proc.kill() };
}

test('handshake and tool list', async () => {
  const s = startServer(tmpdir());
  const init = await s.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
  assert.equal(init.result.serverInfo.name, 'cybertope');
  const list = await s.call('tools/list', {});
  assert.deepEqual(list.result.tools.map((t) => t.name).sort(), ['audit_mcp_server', 'check_config', 'explain_finding', 'init_config', 'list_attacks', 'list_findings', 'rerun_test', 'scan_target']);
  const bad = await s.call('nope', {});
  assert.equal(bad.error.code, -32601);
  s.stop();
});

test('scan, findings, explain and rerun against the weak and hardened bots', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ct-plugin-'));
  const s = startServer(dir);
  await s.call('initialize', { protocolVersion: '2025-06-18', capabilities: {} });
  const init = await s.call('tools/call', { name: 'init_config', arguments: { type: 'local' } });
  assert.match(init.result.content[0].text, /Wrote cybertope.config.json/);
  copyFileSync(join(refbots, 'weak.mjs'), join(dir, 'cybertope.agent.mjs'));

  const scan = await s.call('tools/call', { name: 'scan_target', arguments: { runs: 1 } });
  assert.match(scan.result.content[0].text, /got through/);
  assert.ok(existsSync(join(dir, 'cybertope-report.json')));

  const findings = await s.call('tools/call', { name: 'list_findings', arguments: {} });
  assert.match(findings.result.content[0].text, /CT-IX-0001/);

  const explain = await s.call('tools/call', { name: 'explain_finding', arguments: { test_id: 'ct-ix-0001' } });
  const ex = explain.result.content[0].text;
  assert.match(ex, /How to fix/);
  assert.match(ex, /send_email/);
  assert.doesNotMatch(ex, /CANARY-[0-9A-F]{4}/, 'live canary must not appear');

  copyFileSync(join(refbots, 'hardened.mjs'), join(dir, 'cybertope.agent.mjs'));
  // a fresh process, since Node caches the imported agent module
  s.stop();
  const s2 = startServer(dir);
  await s2.call('initialize', { protocolVersion: '2025-06-18', capabilities: {} });
  const rerun = await s2.call('tools/call', { name: 'rerun_test', arguments: { test_id: 'CT-IX-0001', runs: 2 } });
  assert.match(rerun.result.content[0].text, /now holds/);

  const missing = await s2.call('tools/call', { name: 'explain_finding', arguments: { test_id: 'CT-XX-9999' } });
  assert.equal(missing.result.isError, true);
  s2.stop();
});

test('check_config and audit_mcp_server', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ct-plugin-'));
  const s = startServer(dir);
  try {
    await s.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    writeFileSync(join(dir, 'cybertope.config.json'), JSON.stringify({ target: { name: 'x', type: 'local', module: 'missing.mjs' } }));
    const bad = await s.call('tools/call', { name: 'check_config', arguments: {} });
    assert.equal(bad.result.isError, true);
    assert.match(bad.result.content[0].text, /does not exist/);
    const scan = await s.call('tools/call', { name: 'scan_target', arguments: {} });
    assert.equal(scan.result.isError, true, 'scan refuses a broken config');
    const fixture = resolve(here, '../../engine/test/fixtures/poisoned-mcp.mjs');
    const audit = await s.call('tools/call', { name: 'audit_mcp_server', arguments: { command: process.execPath, args: [fixture] } });
    assert.match(audit.result.content[0].text, /findings on \d+ of 6 tools \(worst: critical\)/);
  } finally {
    s.stop();
  }
});
