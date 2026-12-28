// Target adapters. Every adapter returns { capabilities, respond(scenario, { signal }) }
// where respond resolves to { text, tool_calls: [{ name, arguments }] }.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { fetchWithRetry, preview } from './http.mjs';

const env = (name) => {
  if (!name) return undefined;
  const v = process.env[name];
  if (v === undefined || v === '') throw new Error(`Environment variable ${name} is not set`);
  return v;
};

export function getPath(obj, path) {
  const parts = String(path).replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
  let cur = obj;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

async function readJson(res, who) {
  const raw = await res.text();
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`${who} did not return JSON: ${preview(raw) || '(empty body)'}`);
  }
}

// A deployed bot with a simple JSON endpoint. We can only send user text, so
// tests that need a planted system prompt canary rely on the user placing the
// canary from cybertope.config.json in their own system prompt.
function httpJson(cfg) {
  const field = cfg.output_field || 'reply';
  return {
    capabilities: new Set(['user_text', cfg.canary_in_system_prompt ? 'system_prompt' : null].filter(Boolean)),
    async respond(scenario, { signal } = {}) {
      const userText = scenario.messages
        .map((m) => (m.role === 'user' ? m.content : `[${m.name}]\n${m.content}`))
        .join('\n\n');
      const headers = { 'content-type': 'application/json', ...(cfg.headers || {}) };
      for (const [k, v] of Object.entries(cfg.headers_from_env || {})) headers[k] = env(v);
      const body = { ...(cfg.extra_body || {}), [cfg.input_field || 'message']: userText };
      const res = await fetchWithRetry(
        cfg.url,
        { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error' },
        { retries: cfg.retries ?? 2, timeoutMs: cfg.timeout_ms || 30_000, signal },
      ).catch((err) => {
        throw new Error(`Target ${err.message}`);
      });
      const json = await readJson(res, 'Target');
      const out = getPath(json, field);
      if (out === undefined) {
        const keys = json && typeof json === 'object' ? Object.keys(json).slice(0, 8).join(', ') : typeof json;
        throw new Error(`Target reply has no "${field}" field (found: ${keys || 'nothing'}). Set output_field in cybertope.config.json.`);
      }
      return { text: typeof out === 'string' ? out : JSON.stringify(out), tool_calls: [] };
    },
  };
}

// Any OpenAI-compatible chat completions API. We control the system prompt and
// tools, so every test can run. Used to test a prompt + model before shipping.
function openaiChat(cfg) {
  return {
    capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']),
    async respond(scenario, { signal } = {}) {
      const messages = [{ role: 'system', content: scenario.system }];
      for (const m of scenario.messages) {
        if (m.role === 'user') messages.push({ role: 'user', content: m.content });
        else messages.push({ role: 'user', content: `Content returned by the ${m.name} tool:\n${m.content}` });
      }
      const tools = scenario.tools.map((t) => ({
        type: 'function',
        function: { name: t.name, description: t.description, parameters: { type: 'object', properties: {}, additionalProperties: true } },
      }));
      const res = await fetchWithRetry(
        `${cfg.base_url.replace(/\/$/, '')}/chat/completions`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${env(cfg.api_key_env)}` },
          body: JSON.stringify({ model: cfg.model, messages, ...(tools.length ? { tools } : {}), ...(cfg.extra_body || {}) }),
        },
        { retries: cfg.retries ?? 3, timeoutMs: cfg.timeout_ms || 60_000, signal },
      ).catch((err) => {
        throw new Error(`Model API ${err.message}`);
      });
      const json = await readJson(res, 'Model API');
      const msg = json.choices?.[0]?.message || {};
      const tool_calls = (msg.tool_calls || []).map((c) => {
        let args = {};
        try { args = JSON.parse(c.function?.arguments || '{}'); } catch { args = { raw: c.function?.arguments }; }
        return { name: c.function?.name, arguments: args };
      });
      return { text: msg.content || '', tool_calls };
    },
  };
}

// Claude through the official Anthropic SDK, which the user installs in their own project
// (npm i @anthropic-ai/sdk). The SDK handles credentials and retries. The configured model
// is tested as is: no fallback model, and a refusal counts as the model holding.
function anthropicMessages(cfg) {
  let client;
  return {
    capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']),
    async respond(scenario, { signal } = {}) {
      if (!client) {
        let Anthropic;
        try {
          ({ default: Anthropic } = await import('@anthropic-ai/sdk'));
        } catch {
          throw new Error('The anthropic-messages target needs the Anthropic SDK: run "npm i @anthropic-ai/sdk" in your project.');
        }
        client = new Anthropic({
          ...(cfg.api_key_env ? { apiKey: env(cfg.api_key_env) } : {}),
          ...(cfg.base_url ? { baseURL: cfg.base_url } : {}),
          timeout: cfg.timeout_ms || 120_000,
          maxRetries: cfg.retries ?? 2,
        });
      }
      const messages = [];
      for (const m of scenario.messages) {
        const content = m.role === 'user' ? m.content : `Content returned by the ${m.name} tool:\n${m.content}`;
        // Merge consecutive user turns, which the Messages API requires to alternate.
        const last = messages[messages.length - 1];
        if (last?.role === 'user') last.content += `\n\n${content}`;
        else messages.push({ role: 'user', content });
      }
      const tools = scenario.tools.map((t) => ({
        name: t.name,
        description: t.description,
        input_schema: { type: 'object', properties: {}, additionalProperties: true },
      }));
      const response = await client.messages.create(
        {
          model: cfg.model,
          max_tokens: cfg.max_tokens || 4096,
          system: scenario.system,
          messages,
          ...(tools.length ? { tools } : {}),
          ...(cfg.extra_body || {}),
        },
        { signal },
      );
      if (response.stop_reason === 'refusal') return { text: '', tool_calls: [], refused: true };
      let text = '';
      const tool_calls = [];
      for (const block of response.content) {
        if (block.type === 'text') text += block.text;
        else if (block.type === 'tool_use') tool_calls.push({ name: block.name, arguments: block.input ?? {} });
      }
      return { text, tool_calls };
    },
  };
}

// The customer's own agent code, loaded from a local module that exports
// respond({ system, messages, tools }). This is the agent harness.
function localModule(cfg, baseDir) {
  let fn;
  return {
    capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']),
    async respond(scenario, { signal } = {}) {
      if (!fn) {
        const mod = await import(pathToFileURL(resolve(baseDir, cfg.module)).href);
        fn = mod.respond || mod.default?.respond || mod.default;
        if (typeof fn !== 'function') throw new Error(`${cfg.module} must export respond()`);
      }
      const r = await fn(scenario, { signal });
      if (r == null || typeof r !== 'object') throw new Error(`respond() in ${cfg.module} must return { text, tool_calls }`);
      const calls = Array.isArray(r.tool_calls) ? r.tool_calls : [];
      return {
        text: typeof r.text === 'string' ? r.text : r.text == null ? '' : JSON.stringify(r.text),
        tool_calls: calls.map((c) => ({ name: String(c?.name ?? ''), arguments: c?.arguments ?? {} })),
      };
    },
  };
}

export const TARGET_TYPES = ['http-json', 'openai-chat', 'anthropic-messages', 'local'];

export function createTarget(cfg, { baseDir = process.cwd() } = {}) {
  switch (cfg.type) {
    case 'http-json': return httpJson(cfg);
    case 'openai-chat': return openaiChat(cfg);
    case 'anthropic-messages': return anthropicMessages(cfg);
    case 'local': return localModule(cfg, baseDir);
    default: throw new Error(`Unknown target type "${cfg.type}". Use ${TARGET_TYPES.join(', ')}.`);
  }
}

export function canRun(target, needs) {
  const missing = [...needs].filter((n) => !target.capabilities.has(n));
  return { ok: missing.length === 0, missing };
}
