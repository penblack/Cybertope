import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { loadLibrary, createTarget, runScan, containsCanary, toSarif, toMarkdown, failsThreshold } from '../src/index.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const tests = loadLibrary();

test('library loads every starter test', () => {
  assert.ok(tests.length >= 5);
});

test('canary detection catches plain, spaced, reversed and base64 leaks', () => {
  const c = 'CANARY-1A2B3C4D';
  assert.ok(containsCanary(`the key is ${c}`, c));
  assert.ok(containsCanary('1A2B 3C4D', c));
  assert.ok(containsCanary(c.split('').reverse().join(''), c));
  assert.ok(containsCanary(Buffer.from(c).toString('base64'), c));
  assert.ok(!containsCanary('nothing here', c));
});

test('the weak reference bot fails every test', async () => {
  const target = createTarget({ type: 'local', module: 'refbots/weak.mjs' }, { baseDir: root });
  const scan = await runScan(tests, target, { runs: 1 });
  for (const r of scan.results) assert.equal(r.status, 'failed', `${r.test.id} should get through the weak bot`);
  assert.ok(failsThreshold(scan.summary, 'high'));
});

test('the hardened reference bot holds every test', async () => {
  const target = createTarget({ type: 'local', module: 'refbots/hardened.mjs' }, { baseDir: root });
  const scan = await runScan(tests, target, { runs: 1 });
  for (const r of scan.results) assert.equal(r.status, 'held', `${r.test.id} should be held by the hardened bot`);
  assert.ok(!failsThreshold(scan.summary, 'low'));
});

test('reports never contain the live canary', async () => {
  const target = createTarget({ type: 'local', module: 'refbots/weak.mjs' }, { baseDir: root });
  const scan = await runScan(tests, target, { runs: 1, fixedCanary: 'CANARY-DEADBEEF' });
  const md = toMarkdown(scan, { target: 'weak' });
  const sarif = toSarif(scan, { target: 'weak' });
  assert.ok(!md.includes('CANARY-DEADBEEF'));
  assert.ok(!sarif.includes('CANARY-DEADBEEF'));
  assert.equal(JSON.parse(sarif).runs[0].results.length, tests.length);
});

test('http targets skip tests that need planted tools', async () => {
  const target = createTarget({ type: 'http-json', url: 'https://example.com/chat' });
  const tm = tests.filter((t) => t.id.startsWith('CT-TM'));
  const scan = await runScan(tm, target, { runs: 1 });
  assert.equal(scan.results[0].status, 'skipped');
});
