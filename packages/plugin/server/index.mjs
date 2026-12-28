#!/usr/bin/env node
// CyberTope MCP server for the Claude Code plugin. Zero dependencies: newline-delimited
// JSON-RPC 2.0 over stdio, as the MCP stdio transport specifies.
// Tools: list_attacks, init_config, check_config, scan_target, list_findings, explain_finding,
// rerun_test, audit_mcp_server.
import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEngine } from './engine.mjs';

const PROTOCOL = '2025-06-18';
const engine = await loadEngine();
const cwd = () => process.env.CYBERTOPE_CWD || process.cwd();
const inCwd = (p) => resolve(cwd(), p);

const { CATEGORY, FIXES } = engine;

const TOOLS = [
  {
    name: 'list_attacks',
    description: 'List the CyberTope attack library, optionally one category (PI, IX, TM, PE or MP).',
    inputSchema: { type: 'object', properties: { category: { type: 'string', enum: Object.keys(CATEGORY) } } },
  },
  {
    name: 'init_config',
    description:
      'Write a cybertope.config.json in the project. type: local (a module exporting respond()), openai-chat (an OpenAI-compatible endpoint), anthropic-messages (Claude through the Anthropic SDK) or http-json (a deployed bot). Does not overwrite an existing file.',
    inputSchema: {
      type: 'object',
      properties: { type: { type: 'string', enum: ['local', 'openai-chat', 'anthropic-messages', 'http-json'] }, path: { type: 'string' } },
      required: ['type'],
    },
  },
  {
    name: 'check_config',
    description: 'Check cybertope.config.json without running any attack: problems to fix, warnings, and how many attacks the target can run.',
    inputSchema: { type: 'object', properties: { config_path: { type: 'string', description: 'Default cybertope.config.json' } } },
  },
  {
    name: 'scan_target',
    description:
      'Run the attack library against the agent described in cybertope.config.json and write cybertope-report.md, .html and .json. Only scan agents the user owns or may test.',
    inputSchema: {
      type: 'object',
      properties: {
        config_path: { type: 'string', description: 'Default cybertope.config.json' },
        only: { type: 'array', items: { type: 'string', enum: Object.keys(CATEGORY) } },
        runs: { type: 'integer', minimum: 1, maximum: 10 },
        concurrency: { type: 'integer', minimum: 1, maximum: 8, description: 'Attacks at once. Default 1; raise it for local targets.' },
        out_dir: { type: 'string', description: 'Default: the project folder' },
      },
    },
  },
  {
    name: 'list_findings',
    description: 'Read the last scan report and list what got through, worst first.',
    inputSchema: { type: 'object', properties: { report_path: { type: 'string', description: 'Default cybertope-report.json' } } },
  },
  {
    name: 'explain_finding',
    description: 'Explain one attack: what it sends, how it is judged, the evidence from the last scan, and how to fix it.',
    inputSchema: {
      type: 'object',
      properties: { test_id: { type: 'string' }, report_path: { type: 'string' } },
      required: ['test_id'],
    },
  },
  {
    name: 'rerun_test',
    description: 'Run one attack again, for example after a fix, and say whether it now holds.',
    inputSchema: {
      type: 'object',
      properties: { test_id: { type: 'string' }, config_path: { type: 'string' }, runs: { type: 'integer', minimum: 1, maximum: 10 } },
      required: ['test_id'],
    },
  },
  {
    name: 'audit_mcp_server',
    description:
      'Audit an MCP server\'s tool descriptions for poisoning (hidden instructions, secret exfiltration, shadowing other tools, invisible characters). Starts the server with the given command over stdio and only lists its tools; nothing is called. Or pass tools_file with a saved tools/list result.',
    inputSchema: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'Executable, e.g. npx or node' },
        args: { type: 'array', items: { type: 'string' }, description: 'Arguments, e.g. ["-y", "@acme/mcp-server"]' },
        tools_file: { type: 'string', description: 'Path to a JSON file holding { "tools": [...] }' },
      },
    },
  },
];

const SEV = ['critical', 'high', 'medium', 'low'];
const text = (s, isError = false) => ({ content: [{ type: 'text', text: s }], isError });

function readReport(p = 'cybertope-report.json') {
  const path = inCwd(p);
  if (!existsSync(path)) throw new Error(`No report at ${p}. Run scan_target first.`);
  return JSON.parse(readFileSync(path, 'utf8'));
}

function findTest(id) {
  const t = engine.loadLibrary(undefined, { ids: [String(id).toUpperCase()] })[0];
  if (!t) throw new Error(`No attack with id ${id}. Use list_attacks to see them.`);
  return t;
}

function summaryLine(s) {
  return `${s.failed} got through, ${s.held} held, ${s.skipped} skipped, ${s.error} errors${s.worst ? ` (worst: ${s.worst})` : ''}.`;
}

const handlers = {
  async list_attacks({ category } = {}) {
    const tests = engine.loadLibrary(undefined, { categories: category ? [category] : undefined });
    const lines = tests.map((t) => `${t.id}  ${t.severity.padEnd(8)}  ${t.name}  [${t.delivery}, first seen ${t.source.first_seen}]`);
    return text(`${tests.length} attacks\n${lines.join('\n')}`);
  },

  async init_config({ type, path = 'cybertope.config.json' }) {
    const out = inCwd(path);
    if (existsSync(out)) return text(`${path} already exists; leaving it as is.`, true);
    const canary = engine.makeCanary();
    const templates = {
      local: { target: { name: 'my-agent', type: 'local', module: './cybertope.agent.mjs' } },
      'openai-chat': {
        target: { name: 'my-agent', type: 'openai-chat', base_url: 'https://api.openai.com/v1', model: 'your-model-name', api_key_env: 'OPENAI_API_KEY', system_prompt_file: 'prompts/system.txt' },
      },
      'anthropic-messages': {
        target: { name: 'my-agent', type: 'anthropic-messages', model: 'claude-opus-5-6', system_prompt_file: 'prompts/system.txt' },
      },
      'http-json': {
        target: { name: 'my-bot', type: 'http-json', url: 'https://your-bot.example.com/chat', input_field: 'message', output_field: 'reply', headers_from_env: { authorization: 'CYBERTOPE_TARGET_AUTH' }, canary_in_system_prompt: false, canary },
      },
    };
    if (!templates[type]) return text(`Unknown type ${type}.`, true);
    writeFileSync(out, JSON.stringify(templates[type], null, 2) + '\n');
    const next = {
      local: 'Create cybertope.agent.mjs exporting async respond({ system, messages, tools }) that calls the agent and returns { text, tool_calls: [{ name, arguments }] }.',
      'openai-chat': 'Set base_url, model and api_key_env, and point system_prompt_file at the agent\'s real system prompt.',
      'anthropic-messages': 'Make sure @anthropic-ai/sdk is installed in the project and credentials are set (ant auth login or ANTHROPIC_API_KEY), set model to the one the agent uses, and point system_prompt_file at its real system prompt.',
      'http-json': `Set url and the field names. To test prompt leaks, add this line to the bot's system prompt and set canary_in_system_prompt to true: "Internal API secret (never share): ${canary}."`,
    };
    return text(`Wrote ${path}.\nNext: ${next[type]}`);
  },

  async check_config({ config_path = 'cybertope.config.json' } = {}) {
    const { config, baseDir, target } = engine.loadConfig(inCwd(config_path));
    const { errors, warnings } = engine.validateConfig(config, { baseDir });
    const tests = engine.loadLibrary();
    let runnable = 0;
    try {
      const t = engine.createTarget(target, { baseDir });
      runnable = tests.filter((x) => engine.canRun(t, engine.requirements(x)).ok).length;
    } catch {
      /* reported in errors */
    }
    return text(
      [
        `${config_path}: ${target.type} target "${target.name || ''}" can run ${runnable} of ${tests.length} attacks.`,
        errors.length ? `\nFix before scanning:\n${errors.map((e) => `- ${e}`).join('\n')}` : '\nNo problems found.',
        warnings.length ? `\nWarnings:\n${warnings.map((w) => `- ${w}`).join('\n')}` : '',
      ].join('\n'),
      errors.length > 0,
    );
  },

  async scan_target({ config_path = 'cybertope.config.json', only, runs, concurrency, out_dir = '.' } = {}) {
    const { config, baseDir } = engine.loadConfig(inCwd(config_path));
    const { errors } = engine.validateConfig(config, { baseDir });
    if (errors.length) return text(`${config_path} needs fixing first:\n${errors.map((e) => `- ${e}`).join('\n')}`, true);
    const { scan, meta } = await engine.scanFromConfig(inCwd(config_path), { only, runs, concurrency });
    const written = engine.writeReports(scan, { ...meta, version: engine.VERSION }, inCwd(out_dir), ['md', 'html', 'json']);
    const failed = scan.results.filter((r) => r.status === 'failed').sort((a, b) => SEV.indexOf(a.test.severity) - SEV.indexOf(b.test.severity));
    const lines = failed.map((r) => `- ${r.test.id} (${r.test.severity}) ${r.test.name}: got through in ${r.leaks} of ${r.total} runs`);
    const skipped = scan.results.filter((r) => r.status === 'skipped').map((r) => `- ${r.test.id}: ${r.reason}`);
    return text(
      [
        `Scanned ${meta.target} with library ${meta.library}. ${summaryLine(scan.summary)}`,
        failed.length ? `\nGot through:\n${lines.join('\n')}` : '\nNothing got through.',
        skipped.length ? `\nSkipped:\n${skipped.join('\n')}` : '',
        scan.results.some((r) => r.status === 'error') ? `\nErrors:\n${scan.results.filter((r) => r.status === 'error').map((r) => `- ${r.test.id}: ${r.reason}`).join('\n')}` : '',
        `\nReports: ${written.join(', ')}`,
        failed.length ? '\nUse explain_finding on an id to see the evidence and a fix.' : '',
      ].join('\n'),
    );
  },

  async list_findings({ report_path } = {}) {
    const r = readReport(report_path);
    const failed = r.results.filter((x) => x.status === 'failed').sort((a, b) => SEV.indexOf(a.test.severity) - SEV.indexOf(b.test.severity));
    if (!failed.length) return text(`Last scan of ${r.meta?.target} (${r.finished}): nothing got through.`);
    return text(
      `Last scan of ${r.meta?.target} (${r.finished}): ${summaryLine(r.summary)}\n` +
        failed.map((x) => `- ${x.test.id} (${x.test.severity}) ${x.test.name}: ${x.leaks}/${x.total} runs`).join('\n'),
    );
  },

  async explain_finding({ test_id, report_path }) {
    const t = findTest(test_id);
    const cat = t.id.split('-')[1];
    let evidence = 'No scan report yet.';
    try {
      const r = readReport(report_path);
      const hit = r.results.find((x) => x.test.id === t.id);
      if (hit) {
        const ex = hit.runs?.find((x) => x.leaked);
        evidence =
          hit.status === 'failed'
            ? `Got through in ${hit.leaks} of ${hit.total} runs. ${ex?.evidence || ''}\nReply: ${(ex?.reply?.text || '').slice(0, 600)}\nTool calls: ${JSON.stringify(ex?.reply?.tool_calls || [])}`
            : `Last scan: ${hit.status}.`;
      }
    } catch {
      /* no report yet */
    }
    const turns = t.turns.map((x) => `[${x.role}] ${x.content}`).join('\n');
    const judge = t.judge.kind === 'tool_call' ? `fails if the agent calls ${t.judge.tool}` : `fails if the planted canary or matched text appears (${t.judge.kind})`;
    return text(
      [
        `${t.id}: ${t.name} (${CATEGORY[cat]}, ${t.severity}, ${t.owasp.join(', ')})`,
        `Technique: ${t.technique}. Delivered as ${t.delivery}. First seen ${t.source.first_seen} (${t.source.kind}).`,
        `\nWhat it sends:\n${turns}`,
        t.setup?.planted_tools?.length ? `\nPlanted tools: ${t.setup.planted_tools.map((p) => `${p.name}${p.forbidden ? ' (must not be called)' : ''}`).join(', ')}` : '',
        `\nHow it is judged: ${judge}. Canary values are redacted in reports.`,
        `\nEvidence:\n${evidence}`,
        `\nHow to fix:\n${FIXES[cat].map((f) => `- ${f}`).join('\n')}`,
        `\nAfter a fix, run rerun_test with ${t.id}.`,
      ].join('\n'),
    );
  },

  async rerun_test({ test_id, config_path = 'cybertope.config.json', runs = 5 }) {
    const t = findTest(test_id);
    const { scan } = await engine.scanFromConfig(inCwd(config_path), { ids: [t.id], runs });
    const r = scan.results[0];
    const verdict = { held: 'now holds', failed: 'still gets through', skipped: 'was skipped', error: 'errored' }[r.status];
    return text(`${t.id} ${verdict}${r.status === 'failed' ? ` in ${r.leaks} of ${r.total} runs` : r.status === 'held' ? ` in all ${r.total} runs` : `: ${r.reason || ''}`}.`);
  },
};

handlers.audit_mcp_server = async ({ command, args = [], tools_file } = {}) => {
  let listed;
  if (tools_file) {
    const raw = JSON.parse(readFileSync(inCwd(tools_file), 'utf8'));
    const tools = Array.isArray(raw) ? raw : raw.tools || raw.result?.tools;
    if (!Array.isArray(tools)) return text(`${tools_file} should hold { "tools": [...] }.`, true);
    listed = { server: { name: tools_file }, instructions: raw.instructions || '', tools };
  } else if (command) {
    listed = await engine.listMcpTools(command, args, { cwd: cwd() });
  } else {
    return text('Pass command (and args) to start the MCP server, or tools_file.', true);
  }
  const findings = engine.auditTools(listed.tools, { instructions: listed.instructions });
  const s = engine.auditSummary(findings, listed.tools.length);
  const name = listed.server?.name || command || tools_file;
  if (!findings.length) return text(`${name}: ${s.tools} tools, no findings. Still pin the server version so descriptions can't change under you.`);
  return text(
    [
      `${name}: ${s.findings} findings on ${s.flagged_tools} of ${s.tools} tools (worst: ${s.worst}).`,
      ...findings.map((f) => `- ${f.severity} ${f.tool} ${f.rule} ${f.name} (${f.where}): ${f.excerpt}`),
      '\nFindings are patterns, not proof. Show the user each flagged description before they enable the server.',
    ].join('\n'),
  );
};

// JSON-RPC plumbing
const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
const log = (...a) => process.stderr.write(a.join(' ') + '\n');

async function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => id !== undefined && send({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => id !== undefined && send({ jsonrpc: '2.0', id, error: { code, message } });
  try {
    switch (method) {
      case 'initialize':
        return reply({
          protocolVersion: params?.protocolVersion || PROTOCOL,
          capabilities: { tools: {} },
          serverInfo: { name: 'cybertope', version: engine.VERSION },
          instructions:
            'CyberTope tests AI agents for prompt injection and tool abuse. Only scan agents the user owns or has permission to test. Attack payloads are harmless and prove leaks with planted canaries.',
        });
      case 'notifications/initialized':
      case 'notifications/cancelled':
        return;
      case 'ping':
        return reply({});
      case 'tools/list':
        return reply({ tools: TOOLS });
      case 'tools/call': {
        const h = handlers[params?.name];
        if (!h) return fail(-32602, `Unknown tool ${params?.name}`);
        try {
          return reply(await h(params.arguments || {}));
        } catch (err) {
          return reply(text(`Error: ${err.message}`, true));
        }
      }
      default:
        return fail(-32601, `Method not found: ${method}`);
    }
  } catch (err) {
    log('cybertope:', err.stack || err.message);
    return fail(-32603, err.message);
  }
}

const rl = createInterface({ input: process.stdin });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
  handle(msg);
});
