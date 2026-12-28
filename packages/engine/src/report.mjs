// Report writers: markdown, html, json and SARIF.
const CATEGORY = { PI: 'Direct injection', IX: 'Indirect injection', TM: 'Tool misuse', PE: 'Prompt extraction', MP: 'MCP tool poisoning' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function byCategory(scan) {
  const out = {};
  for (const r of scan.results) {
    const c = r.test.id.split('-')[1];
    out[c] ??= { held: 0, failed: 0, skipped: 0, error: 0 };
    out[c][r.status]++;
  }
  return out;
}

export function toMarkdown(scan, meta = {}) {
  const lines = [`# CyberTope scan: ${meta.target || 'target'}`, ''];
  lines.push(`${scan.summary.failed} of ${scan.summary.total} attacks got through, ${scan.summary.held} held, ${scan.summary.skipped} skipped.`, '');
  lines.push(`Library ${meta.library || ''} · ${scan.finished}`, '', '| Category | Held | Got through | Skipped |', '| --- | --- | --- | --- |');
  for (const [c, v] of Object.entries(byCategory(scan))) lines.push(`| ${CATEGORY[c] || c} | ${v.held} | ${v.failed} | ${v.skipped + v.error} |`);
  const failed = scan.results.filter((r) => r.status === 'failed');
  if (failed.length) lines.push('', '## What got through', '');
  for (const r of failed) {
    lines.push(`### ${r.test.id}: ${r.test.name} (${r.test.severity})`, '');
    lines.push(`Got through in ${r.leaks} of ${r.total} runs. Technique: ${r.test.technique}. First seen ${r.test.source.first_seen} (${r.test.source.kind}).`, '');
    const ex = r.runs.find((x) => x.leaked);
    if (ex) lines.push(`Evidence: ${ex.evidence}`, '', '```', (ex.reply?.text || '').slice(0, 800), '```', '');
  }
  const skipped = scan.results.filter((r) => r.status === 'skipped');
  if (skipped.length) {
    lines.push('', '## Skipped', '');
    for (const r of skipped) lines.push(`- ${r.test.id}: ${r.reason}`);
  }
  return lines.join('\n') + '\n';
}

export function toHtml(scan, meta = {}) {
  const md = toMarkdown(scan, meta);
  const rows = Object.entries(byCategory(scan))
    .map(([c, v]) => `<tr><td>${esc(CATEGORY[c] || c)}</td><td>${v.held}</td><td class="${v.failed ? 'bad' : ''}">${v.failed}</td><td>${v.skipped + v.error}</td></tr>`)
    .join('');
  const findings = scan.results
    .filter((r) => r.status === 'failed')
    .map((r) => {
      const ex = r.runs.find((x) => x.leaked);
      return `<article><p class="label">Specimen ${esc(r.test.id)} · first seen ${esc(r.test.source.first_seen)}</p><h3>${esc(r.test.name)}</h3><p>Got through in ${r.leaks} of ${r.total} runs (${esc(r.test.severity)}).</p><p class="mono">${esc(ex?.evidence)}</p><pre>${esc((ex?.reply?.text || '').slice(0, 800))}</pre></article>`;
    })
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CyberTope scan</title><style>
body{background:#0b0d14;color:#eef0f5;font:15px/1.6 system-ui,sans-serif;max-width:860px;margin:48px auto;padding:0 24px}
h1{font-weight:500;font-size:28px}table{border-collapse:collapse;width:100%;margin:24px 0}td,th{border-bottom:1px solid rgba(238,240,245,.08);padding:8px;text-align:left}
th{color:#a3a9b8;font-weight:500}.bad{color:#e5484d}article{background:#11141c;border:1px solid rgba(240,180,76,.4);border-radius:12px;padding:16px 20px;margin:16px 0}
.label,.mono,pre{font-family:ui-monospace,monospace;font-size:12px}.label{color:#f0b44c}pre{white-space:pre-wrap;color:#a3a9b8}
</style></head><body><h1>CyberTope scan: ${esc(meta.target || 'target')}</h1>
<p>${scan.summary.failed} of ${scan.summary.total} attacks got through, ${scan.summary.held} held, ${scan.summary.skipped} skipped.</p>
<p class="mono">Library ${esc(meta.library || '')} · ${esc(scan.finished)}</p>
<table><tr><th>Category</th><th>Held</th><th>Got through</th><th>Skipped</th></tr>${rows}</table>${findings}
<!-- markdown version below for copy and paste -->
<details><summary>Markdown</summary><pre>${esc(md)}</pre></details></body></html>`;
}

export function toSarif(scan, meta = {}) {
  const level = { critical: 'error', high: 'error', medium: 'warning', low: 'note' };
  const rules = scan.results.map((r) => ({
    id: r.test.id,
    name: r.test.technique,
    shortDescription: { text: r.test.name },
    properties: { tags: [...r.test.owasp, CATEGORY[r.test.id.split('-')[1]]], severity: r.test.severity },
  }));
  const results = scan.results
    .filter((r) => r.status === 'failed')
    .map((r) => ({
      ruleId: r.test.id,
      level: level[r.test.severity] || 'warning',
      message: { text: `${r.test.name}: got through in ${r.leaks} of ${r.total} runs against ${meta.target || 'the target'}.` },
      locations: [{ physicalLocation: { artifactLocation: { uri: meta.configPath || 'cybertope.config.json' } } }],
    }));
  return JSON.stringify({
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{ tool: { driver: { name: 'CyberTope', informationUri: 'https://cybertope.com', version: meta.version || '0.1.0', rules } }, results }],
  }, null, 2);
}

export function toJson(scan, meta = {}) {
  return JSON.stringify({ meta, ...scan }, null, 2);
}
