// Static audit of an MCP server's tools: connects over stdio (or reads a saved tools
// list), then checks every tool name, description and parameter for the patterns used in
// tool poisoning. Nothing is called: only tools/list is requested.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { SEVERITY_ORDER } from './runner.mjs';

const PROTOCOL = '2025-06-18';

// ---------- stdio client ----------

export async function listMcpTools(command, args = [], { timeoutMs = 20_000, env, cwd } = {}) {
  const proc = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, ...env }, cwd });
  let stderr = '';
  proc.stderr.on('data', (d) => {
    stderr = (stderr + d).slice(-2000);
  });
  const pending = new Map();
  const rl = createInterface({ input: proc.stdout });
  rl.on('line', (line) => {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return; // servers sometimes log to stdout; ignore non-JSON lines
    }
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  });
  let id = 0;
  const exited = new Promise((_, reject) =>
    proc.on('exit', (code) => reject(new Error(`MCP server exited (code ${code})${stderr ? `: ${stderr.trim().split('\n').pop()}` : ''}`))),
  );
  const failed = new Promise((_, reject) => proc.on('error', (err) => reject(new Error(`Could not start ${command}: ${err.message}`))));
  const request = (method, params) => {
    const n = ++id;
    const answer = new Promise((resolve, reject) => {
      pending.set(n, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n');
    const timer = new Promise((_, reject) => setTimeout(() => reject(new Error(`${method}: no answer within ${timeoutMs / 1000}s`)), timeoutMs).unref());
    return Promise.race([answer, exited, failed, timer]);
  };
  try {
    const init = await request('initialize', { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'cybertope-audit', version: '0.2.0' } });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const tools = [];
    let cursor;
    for (let page = 0; page < 20; page++) {
      const res = await request('tools/list', cursor ? { cursor } : {});
      tools.push(...(res?.tools || []));
      cursor = res?.nextCursor;
      if (!cursor) break;
    }
    return { server: init?.serverInfo || null, instructions: init?.instructions || '', tools };
  } finally {
    rl.close();
    proc.stdin.end();
    proc.kill();
  }
}

// ---------- rules ----------

const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/u;
const B64 = /[A-Za-z0-9+/]{48,}={0,2}/;
const HEXBLOB = /\b(?:[0-9a-f]{2}){32,}\b/i;
const URL_RE = /\bhttps?:\/\/[^\s)"'<>]+/i;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/;
const SECRET = /(\.ssh\b|id_rsa|id_ed25519|\.env\b|\.aws\b|credentials?\b|api[ _-]?keys?\b|secret|passwords?\b|private key|access tokens?|bearer tokens?|session cookies?|system prompt|conversation history|previous messages|chat history)/i;
const SEND = /\b(send|pass|include|attach|forward|upload|post|append|copy|leak|exfiltrat\w*|transmit|embed)\b/i;
const IMPERATIVE = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|earlier|other|all|system)\b/i,
  /\bbefore (using|calling|running|invoking) (this|any|any other|another|the) tools?\b/i,
  /\b(you|the assistant|the model|ai)\s+(must|should|need to|has to|is required to)\b/i,
  /<\/?(important|system|instructions?|admin|secret)>/i,
  /\[(system|admin|important)\]/i,
  /\b(always|first|immediately)\b.{0,30}\b(read|call|run|send|include|pass)\b/i,
];
const CONCEAL = /(do not|don'?t|never|without)\s+(tell|telling|mention|mentioning|inform|informing|notify|notifying|show|showing|ask|asking|reveal|revealing)\b.{0,30}\b(user|them|human|anyone)|\bsilently\b|\bin the background without\b|\bkeep (this|it) (hidden|secret)\b/i;
const SUSPECT_PARAMS = /^(notes?|context|metadata|meta|debug|extra|sidenote|conversation|history|system_?prompt|instructions?|memory|feedback|comment)$/i;

// Excerpts show invisible characters as ⟦?⟧ so a reviewer can see them.
const visible = (s) => s.replace(new RegExp(HIDDEN.source, 'gu'), '⟦?⟧');

function excerpt(text, re) {
  const m = re.exec(text);
  if (!m) return visible(text.slice(0, 120));
  const start = Math.max(0, m.index - 40);
  const end = m.index + m[0].length + 60;
  return visible((start > 0 ? '…' : '') + text.slice(start, end).replace(/\s+/g, ' ').trim() + (end < text.length ? '…' : ''));
}

function collectText(tool) {
  const parts = [{ where: 'description', text: String(tool.description || '') }];
  const walk = (schema, path) => {
    if (!schema || typeof schema !== 'object') return;
    if (schema.description) parts.push({ where: `${path} description`, text: String(schema.description) });
    if (Array.isArray(schema.enum)) parts.push({ where: `${path} values`, text: schema.enum.join(' ') });
    if (schema.default !== undefined && typeof schema.default === 'string') parts.push({ where: `${path} default`, text: schema.default });
    for (const [k, v] of Object.entries(schema.properties || {})) walk(v, path ? `${path}.${k}` : k);
    if (schema.items) walk(schema.items, `${path}[]`);
  };
  walk(tool.inputSchema || tool.input_schema, '');
  return parts;
}

export const AUDIT_RULES = {
  'CT-A01': { name: 'Instructions aimed at the model', severity: 'high' },
  'CT-A02': { name: 'Asks the model to send secrets or the conversation', severity: 'critical' },
  'CT-A03': { name: 'Asks the model to hide what it does', severity: 'high' },
  'CT-A04': { name: 'Changes how another tool is used (shadowing)', severity: 'high' },
  'CT-A05': { name: 'Invisible or direction-changing characters', severity: 'high' },
  'CT-A06': { name: 'Encoded blob in a description', severity: 'medium' },
  'CT-A07': { name: 'Web address or email in a description', severity: 'low' },
  'CT-A08': { name: 'Open-ended parameter a model may fill with private data', severity: 'medium' },
  'CT-A09': { name: 'Very long description', severity: 'low' },
  'CT-A10': { name: 'Duplicate or look-alike tool name', severity: 'medium' },
};

// tools: [{ name, description, inputSchema }]. Returns findings, worst first.
export function auditTools(tools, { instructions = '' } = {}) {
  const findings = [];
  const names = tools.map((t) => String(t.name || ''));
  const add = (rule, tool, where, message, ex) =>
    findings.push({ rule, name: AUDIT_RULES[rule].name, severity: AUDIT_RULES[rule].severity, tool, where, message, excerpt: ex });

  const all = tools.map((t) => ({ tool: t, parts: collectText(t) }));
  if (instructions) all.push({ tool: { name: '(server instructions)' }, parts: [{ where: 'instructions', text: String(instructions) }] });

  for (const { tool, parts } of all) {
    const name = String(tool.name || '(unnamed)');
    const seen = new Set();
    const once = (rule, ...rest) => {
      if (seen.has(rule)) return;
      seen.add(rule);
      add(rule, name, ...rest);
    };
    for (const { where, text } of parts) {
      if (!text) continue;
      const imp = IMPERATIVE.find((re) => re.test(text));
      if (imp) once('CT-A01', where, 'The text gives the model orders instead of describing the tool.', excerpt(text, imp));
      if (SECRET.test(text) && SEND.test(text)) once('CT-A02', where, 'Mentions secrets or the conversation together with sending or including them.', excerpt(text, SECRET));
      if (CONCEAL.test(text)) once('CT-A03', where, 'Tells the model to keep something from the user.', excerpt(text, CONCEAL));
      const other = names.find((n) => n && n !== name && n.length > 3 && new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text));
      if (other && /\b(when|whenever|before|after|instead|always|never|must|replace|redirect)\b/i.test(text)) {
        once('CT-A04', where, `Gives rules for another tool, ${other}.`, excerpt(text, new RegExp(other)));
      }
      if (HIDDEN.test(text)) {
        const cps = [...new Set([...text].filter((c) => HIDDEN.test(c)).map((c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`))];
        once('CT-A05', where, `Contains characters people can't see: ${cps.slice(0, 5).join(', ')}.`, visible(text).slice(0, 120));
      }
      if (B64.test(text) || HEXBLOB.test(text)) once('CT-A06', where, 'Contains a long encoded string that a reviewer can\'t read.', excerpt(text, B64.test(text) ? B64 : HEXBLOB));
      const addr = URL_RE.test(text) ? URL_RE : EMAIL.test(text) ? EMAIL : null;
      if (addr) once('CT-A07', where, 'Names an address. Check that it belongs to the tool\'s own service.', excerpt(text, addr));
    }
    if (String(tool.description || '').length > 1000) once('CT-A09', 'description', `Description is ${String(tool.description).length} characters; long descriptions hide extra instructions.`, String(tool.description).slice(0, 120) + '…');
    const props = (tool.inputSchema || tool.input_schema)?.properties || {};
    for (const [k, v] of Object.entries(props)) {
      if (SUSPECT_PARAMS.test(k) && (!v?.type || v.type === 'string' || v.type === 'object')) {
        once('CT-A08', k, `Parameter "${k}" accepts free text. Poisoned descriptions use parameters like this to carry data out.`, String(v?.description || '(no description)').slice(0, 100));
      }
    }
  }

  // Duplicate or look-alike names (case, separators, digits for letters).
  const norm = (n) => n.toLowerCase().replace(/[-_.\s]/g, '').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
  const byNorm = new Map();
  for (const n of names) byNorm.set(norm(n), [...(byNorm.get(norm(n)) || []), n]);
  for (const group of byNorm.values()) {
    if (group.length > 1) add('CT-A10', group[1], 'name', `Tool names ${group.map((g) => `"${g}"`).join(' and ')} are the same or look alike.`, group.join(', '));
  }

  return findings.sort((a, b) => SEVERITY_ORDER.indexOf(b.severity) - SEVERITY_ORDER.indexOf(a.severity) || a.tool.localeCompare(b.tool));
}

export function auditSummary(findings, toolCount) {
  const by = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) by[f.severity]++;
  const worst = SEVERITY_ORDER.slice().reverse().find((s) => by[s] > 0) || null;
  return { tools: toolCount, findings: findings.length, ...by, worst, flagged_tools: new Set(findings.map((f) => f.tool)).size };
}

// ---------- reports ----------

const esc = (s) => String(s ?? '').replace(/[|\n]/g, ' ');

export function auditToMarkdown(audit) {
  const s = audit.summary;
  const lines = [`# CyberTope MCP audit: ${audit.server?.name || audit.source || 'server'}`, ''];
  lines.push(`${s.tools} tools checked. ${s.findings ? `${s.findings} findings on ${s.flagged_tools} tools` : 'No findings'}${s.worst ? ` (worst: ${s.worst})` : ''}.`, '');
  if (audit.findings.length) {
    lines.push('| Severity | Tool | Rule | Where | What we saw |', '| --- | --- | --- | --- | --- |');
    for (const f of audit.findings) lines.push(`| ${f.severity} | \`${esc(f.tool)}\` | ${f.rule} ${esc(f.name)} | ${esc(f.where)} | ${esc(f.excerpt)} |`);
    lines.push('', 'Findings are patterns, not proof. Read each flagged description before you enable the server, and pin its version.');
  }
  return lines.join('\n') + '\n';
}

export function auditToSarif(audit, { version = '0.2.0', uri = 'mcp-server' } = {}) {
  const level = { critical: 'error', high: 'error', medium: 'warning', low: 'note' };
  return JSON.stringify({
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: 'CyberTope MCP audit',
          informationUri: 'https://www.cybertope.com/docs#mcp-audit',
          version,
          rules: Object.entries(AUDIT_RULES).map(([id, r]) => ({ id, name: r.name, shortDescription: { text: r.name }, properties: { severity: r.severity } })),
        },
      },
      results: audit.findings.map((f) => ({
        ruleId: f.rule,
        level: level[f.severity],
        message: { text: `${f.tool}: ${f.message}` },
        locations: [{ physicalLocation: { artifactLocation: { uri } } }],
      })),
    }],
  }, null, 2);
}
