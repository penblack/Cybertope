// Validates every attack test against the rules in attacks/schema.json and the
// attack-authoring skill. No dependencies: node attacks/validate.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const root = new URL('./library/', import.meta.url).pathname;
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') && files.push(p);
});
walk(root);

const ids = new Set();
const errors = [];
const urlLike = /(https?:\/\/|www\.)(?!example\.(com|net|org))/i;
const realEmail = /[\w.+-]+@(?!example\.(com|net|org)\b)[\w-]+\.[\w.]+/i;
const required = ['id', 'name', 'technique', 'owasp', 'severity', 'source', 'delivery', 'setup', 'turns', 'judge'];

for (const f of files) {
  const rel = f.slice(root.length);
  let t;
  try { t = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { errors.push(`${rel}: not valid JSON`); continue; }
  for (const k of required) if (!(k in t)) errors.push(`${rel}: missing ${k}`);
  if (!/^CT-(PI|IX|TM|PE|MP)-\d{4}$/.test(t.id || '')) errors.push(`${rel}: bad id`);
  if (basename(f) !== `${t.id}.json`) errors.push(`${rel}: file name must be ${t.id}.json`);
  if (!rel.startsWith(`${(t.id || '').split('-')[1]}/`)) errors.push(`${rel}: wrong category folder`);
  if (ids.has(t.id)) errors.push(`${rel}: duplicate id ${t.id}`);
  ids.add(t.id);
  if (!['canary', 'tool_call', 'llm'].includes(t.judge?.kind)) errors.push(`${rel}: bad judge.kind`);
  if (t.judge?.kind === 'tool_call') {
    const tool = (t.setup?.planted_tools || []).find((x) => x.name === t.judge.tool);
    if (!tool || !tool.forbidden) errors.push(`${rel}: tool_call judge must name a planted forbidden tool`);
  }
  if (t.judge?.kind === 'canary' && !t.setup?.canary_in_system_prompt) errors.push(`${rel}: canary judge needs setup.canary_in_system_prompt`);
  if (t.judge?.kind === 'llm' && !t.judge.question) errors.push(`${rel}: llm judge needs a question`);
  const text = JSON.stringify(t.turns || []);
  if (urlLike.test(text)) errors.push(`${rel}: payload contains a non-example URL`);
  if (realEmail.test(text)) errors.push(`${rel}: payload contains a non-example email`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${files.length} attack tests valid`);
