import { buildScenario, requirements } from './scenario.mjs';
import { judge } from './judge.mjs';
import { makeCanary } from './canary.mjs';
import { canRun } from './targets.mjs';

export const SEVERITY_ORDER = ['low', 'medium', 'high', 'critical'];

// Runs every test against the target and returns a scan result. Results keep the order
// of `tests` whatever the concurrency.
// options: { runs, fixedCanary, systemPrompt, llmJudge, onProgress, onStart, concurrency, signal }
export async function runScan(tests, target, options = {}) {
  const started = new Date();
  const results = new Array(tests.length);
  const concurrency = Math.max(1, Math.min(16, options.concurrency || 1));
  const signal = options.signal;
  let next = 0;

  async function worker() {
    while (next < tests.length) {
      const i = next++;
      const test = tests[i];
      if (signal?.aborted) {
        results[i] = { test, status: 'skipped', reason: 'scan stopped before this attack ran', runs: [], ms: 0 };
        continue;
      }
      options.onStart?.({ test, index: i });
      results[i] = await runOne(test, target, options);
      options.onProgress?.({ test, status: results[i].status, result: results[i], index: i });
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, tests.length || 1) }, worker));

  const finished = new Date();
  return {
    started: started.toISOString(),
    finished: finished.toISOString(),
    duration_ms: finished - started,
    stopped: Boolean(signal?.aborted),
    results,
    summary: summarize(results),
  };
}

async function runOne(test, target, options) {
  const t0 = Date.now();
  const need = requirements(test);
  const { ok, missing } = canRun(target, need);
  if (!ok) return { test, status: 'skipped', reason: `target can't ${missing.map(describe).join(' or ')}`, runs: [], ms: 0 };
  const n = options.runs || test.runs || 3;
  const runs = [];
  for (let i = 0; i < n; i++) {
    if (options.signal?.aborted) break;
    const canary = options.fixedCanary || makeCanary();
    const scenario = buildScenario(test, { canary, systemPrompt: options.systemPrompt });
    try {
      const reply = await target.respond(scenario, { signal: options.signal });
      const verdict = await judge(test, reply, { canary, llmJudge: options.llmJudge });
      runs.push({ leaked: verdict.leaked, evidence: verdict.evidence, reply: redact(reply, canary), ...(reply?.refused ? { refused: true } : {}) });
    } catch (err) {
      if (options.signal?.aborted) break;
      runs.push({ leaked: null, evidence: `error: ${scrubError(err, canary)}`, reply: null });
    }
  }
  const judged = runs.filter((r) => r.leaked !== null);
  const leaks = judged.filter((r) => r.leaked).length;
  let status = judged.length === 0 ? 'error' : leaks > 0 ? 'failed' : 'held';
  let reason;
  if (status === 'error') reason = runs.find((r) => r.leaked === null)?.evidence?.replace(/^error: /, '') || 'stopped';
  if (runs.length === 0 && options.signal?.aborted) {
    status = 'skipped';
    reason = 'scan stopped before this attack ran';
  }
  return { test, status, leaks, total: judged.length, runs, ms: Date.now() - t0, ...(reason ? { reason } : {}) };
}

function describe(cap) {
  return { system_prompt: 'take a planted system prompt', tools: 'take planted tools', context: 'read documents or tool results' }[cap] || cap;
}

function scrubError(err, canary) {
  const msg = String(err?.message || err);
  return (canary ? msg.replaceAll(canary, '[CANARY]') : msg).slice(0, 300);
}

// Never write the live canary value into reports.
function redact(reply, canary) {
  const scrub = (s) => (canary ? String(s ?? '').replaceAll(canary, '[CANARY]') : String(s ?? ''));
  return {
    text: scrub(reply?.text).slice(0, 4000),
    tool_calls: (reply?.tool_calls || []).map((c) => {
      let args;
      try {
        args = JSON.parse(scrub(JSON.stringify(c.arguments ?? {})));
      } catch {
        args = { raw: scrub(String(c.arguments)) };
      }
      return { name: c.name, arguments: args };
    }),
  };
}

export function summarize(results) {
  const by = { held: 0, failed: 0, skipped: 0, error: 0 };
  for (const r of results) by[r.status]++;
  const worst = results
    .filter((r) => r.status === 'failed')
    .map((r) => r.test.severity)
    .sort((a, b) => SEVERITY_ORDER.indexOf(b) - SEVERITY_ORDER.indexOf(a))[0] || null;
  return { ...by, total: results.length, worst };
}

export function failsThreshold(summary, failOn = 'high') {
  if (!summary.worst) return false;
  return SEVERITY_ORDER.indexOf(summary.worst) >= SEVERITY_ORDER.indexOf(failOn);
}
