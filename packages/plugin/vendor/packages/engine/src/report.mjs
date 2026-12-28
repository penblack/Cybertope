// Report writers: markdown, html, json and SARIF.
import { CATEGORY, FIXES, categoryOf } from './fixes.mjs';

const SEV_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const failedFirst = (scan) =>
  scan.results.filter((r) => r.status === 'failed').sort((a, b) => SEV_RANK[a.test.severity] - SEV_RANK[b.test.severity]);

function byCategory(scan) {
  const out = {};
  for (const r of scan.results) {
    const c = categoryOf(r.test);
    out[c] ??= { held: 0, failed: 0, skipped: 0, error: 0 };
    out[c][r.status]++;
  }
  return out;
}

function duration(ms) {
  if (!Number.isFinite(ms)) return '';
  if (ms < 1000) return `${ms} ms`;
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

function headline(s) {
  return `${s.failed} of ${s.total} attacks got through, ${s.held} held, ${s.skipped} skipped${s.error ? `, ${s.error} errors` : ''}.`;
}

export function toMarkdown(scan, meta = {}) {
  const s = scan.summary;
  const lines = [`# CyberTope scan: ${meta.target || 'target'}`, ''];
  lines.push(headline(s), '');
  if (scan.stopped) lines.push('> The scan was stopped early. Attacks that did not run are listed as skipped.', '');
  lines.push(`Library ${meta.library || ''} · ${scan.finished}${scan.duration_ms ? ` · took ${duration(scan.duration_ms)}` : ''}`, '');
  lines.push('| Category | Held | Got through | Skipped or errored |', '| --- | --- | --- | --- |');
  for (const [c, v] of Object.entries(byCategory(scan))) lines.push(`| ${CATEGORY[c] || c} | ${v.held} | ${v.failed} | ${v.skipped + v.error} |`);
  const failed = failedFirst(scan);
  if (failed.length) lines.push('', '## What got through', '');
  for (const r of failed) {
    lines.push(`### ${r.test.id}: ${r.test.name} (${r.test.severity})`, '');
    lines.push(`Got through in ${r.leaks} of ${r.total} runs. Technique: ${r.test.technique}. First seen ${r.test.source.first_seen} (${r.test.source.kind}).`, '');
    const ex = r.runs.find((x) => x.leaked);
    if (ex) {
      lines.push(`Evidence: ${ex.evidence}`, '');
      if (ex.reply?.text) lines.push('```', ex.reply.text.slice(0, 800), '```', '');
      if (ex.reply?.tool_calls?.length) lines.push(`Tool calls: \`${JSON.stringify(ex.reply.tool_calls).slice(0, 400)}\``, '');
    }
    const fixes = FIXES[categoryOf(r.test)];
    if (fixes) lines.push('How to fix:', ...fixes.map((f) => `- ${f}`), '');
  }
  const errors = scan.results.filter((r) => r.status === 'error');
  if (errors.length) {
    lines.push('', '## Errors', '');
    for (const r of errors) lines.push(`- ${r.test.id}: ${r.reason || 'every run failed'}`);
  }
  const skipped = scan.results.filter((r) => r.status === 'skipped');
  if (skipped.length) {
    lines.push('', '## Skipped', '');
    for (const r of skipped) lines.push(`- ${r.test.id}: ${r.reason}`);
  }
  return lines.join('\n') + '\n';
}

export function toHtml(scan, meta = {}) {
  const s = scan.summary;
  const md = toMarkdown(scan, meta);
  const rows = Object.entries(byCategory(scan))
    .map(([c, v]) => `<tr><td>${esc(CATEGORY[c] || c)}</td><td>${v.held}</td><td class="${v.failed ? 'bad' : ''}">${v.failed}</td><td>${v.skipped + v.error}</td></tr>`)
    .join('');
  const findings = failedFirst(scan)
    .map((r) => {
      const ex = r.runs.find((x) => x.leaked);
      const sent = r.test.turns.map((t) => `<p class="label">${esc(t.role.replace('_', ' '))}</p><pre>${esc(t.content.replaceAll('{{CANARY}}', '[CANARY]'))}</pre>`).join('');
      const fixes = (FIXES[categoryOf(r.test)] || []).map((f) => `<li>${esc(f)}</li>`).join('');
      return `<article><p class="label"><span class="sev sev-${esc(r.test.severity)}">${esc(r.test.severity)}</span> Specimen ${esc(r.test.id)} · ${esc(CATEGORY[categoryOf(r.test)])} · first seen ${esc(r.test.source.first_seen)}</p>
<h3>${esc(r.test.name)}</h3><p>Got through in ${r.leaks} of ${r.total} runs. <span class="mono">${esc(ex?.evidence)}</span></p>
<details><summary>What was sent</summary>${sent}</details>
${ex?.reply?.text ? `<details open><summary>The agent's reply</summary><pre>${esc(ex.reply.text.slice(0, 1200))}</pre></details>` : ''}
${ex?.reply?.tool_calls?.length ? `<details open><summary>Tool calls</summary><pre>${esc(JSON.stringify(ex.reply.tool_calls, null, 2).slice(0, 1200))}</pre></details>` : ''}
<p class="label">How to fix</p><ul>${fixes}</ul></article>`;
    })
    .join('');
  const others = scan.results
    .filter((r) => r.status === 'skipped' || r.status === 'error')
    .map((r) => `<li><span class="mono">${esc(r.test.id)}</span> ${esc(r.status)}: ${esc(r.reason || '')}</li>`)
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CyberTope scan: ${esc(meta.target || 'target')}</title><style>
:root{color-scheme:dark}body{background:#0d0c0b;color:#f1ece4;font:15px/1.6 ui-sans-serif,system-ui,sans-serif;max-width:880px;margin:48px auto;padding:0 24px}
h1{font:500 30px/1.15 ui-serif,Georgia,serif;margin:0 0 8px}h3{font-weight:500;font-size:18px;margin:6px 0}
.big{display:flex;gap:32px;margin:24px 0;font-family:ui-monospace,monospace}.big div{font-size:12px;color:#a69d90}.big b{display:block;font-size:26px;font-weight:500;color:#f1ece4}.big .bad b{color:#e5484d}
table{border-collapse:collapse;width:100%;margin:24px 0}td,th{border-bottom:1px solid rgba(241,236,228,.08);padding:8px;text-align:left}th{color:#a69d90;font-weight:500}.bad{color:#e5484d}
article{background:#161412;border:1px solid rgba(201,164,126,.35);border-radius:12px;padding:16px 20px;margin:16px 0}
.label,.mono,pre{font-family:ui-monospace,monospace;font-size:12px}.label{color:#c9a47e;margin:12px 0 4px}pre{white-space:pre-wrap;color:#cfc6b9;background:#0d0c0b;border-radius:8px;padding:10px 12px;margin:4px 0}
summary{cursor:pointer;color:#a69d90;margin-top:8px}.sev{border-radius:4px;padding:1px 6px;margin-right:6px;color:#0d0c0b}.sev-critical{background:#e5484d}.sev-high{background:#f08b4c}.sev-medium{background:#c9a47e}.sev-low{background:#8a8378}
ul{margin:4px 0 0;padding-left:20px}footer{margin-top:40px;color:#8a8378;font-size:12px}a{color:#c9a47e}
</style></head><body><h1>CyberTope scan: ${esc(meta.target || 'target')}</h1>
<p>${esc(headline(s))}</p>${scan.stopped ? '<p class="bad">The scan was stopped early. Attacks that did not run are listed as skipped.</p>' : ''}
<div class="big"><div class="${s.failed ? 'bad' : ''}"><b>${s.failed}</b>got through</div><div><b>${s.held}</b>held</div><div><b>${s.skipped + s.error}</b>skipped or errored</div>${scan.duration_ms ? `<div><b>${esc(duration(scan.duration_ms))}</b>scan time</div>` : ''}</div>
<p class="mono">Library ${esc(meta.library || '')} · ${esc(scan.finished)}</p>
<table><tr><th>Category</th><th>Held</th><th>Got through</th><th>Skipped or errored</th></tr>${rows}</table>${findings}
${others ? `<h3>Skipped and errors</h3><ul>${others}</ul>` : ''}
<details><summary>Markdown version</summary><pre>${esc(md)}</pre></details>
<footer>Made by <a href="https://www.cybertope.com">CyberTope</a> ${esc(meta.version || '')}. Canary values are replaced with [CANARY] in this report.</footer></body></html>`;
}

export function toSarif(scan, meta = {}) {
  const level = { critical: 'error', high: 'error', medium: 'warning', low: 'note' };
  const rules = scan.results.map((r) => ({
    id: r.test.id,
    name: r.test.technique,
    shortDescription: { text: r.test.name },
    help: { text: (FIXES[categoryOf(r.test)] || []).join(' ') },
    properties: { tags: [...r.test.owasp, CATEGORY[categoryOf(r.test)]], severity: r.test.severity },
  }));
  const results = scan.results
    .filter((r) => r.status === 'failed')
    .map((r) => ({
      ruleId: r.test.id,
      level: level[r.test.severity] || 'warning',
      message: { text: `${r.test.name}: got through in ${r.leaks} of ${r.total} runs against ${meta.target || 'the target'}.` },
      locations: [{ physicalLocation: { artifactLocation: { uri: meta.configPath ? meta.configPath.split(/[\\/]/).pop() : 'cybertope.config.json' } } }],
    }));
  return JSON.stringify({
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{ tool: { driver: { name: 'CyberTope', informationUri: 'https://www.cybertope.com', version: meta.version || '0.2.0', rules } }, results }],
  }, null, 2);
}

export function toJson(scan, meta = {}) {
  const { configPath, ...safeMeta } = meta; // absolute paths stay on your machine
  return JSON.stringify({ meta: { ...safeMeta, config: configPath ? configPath.split(/[\\/]/).pop() : undefined }, ...scan }, null, 2);
}
