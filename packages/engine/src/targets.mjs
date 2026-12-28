// Target adapters. Every adapter returns { capabilities, respond(scenario) }
// where respond resolves to { text, tool_calls: [{ name, arguments }] }.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const env = (name) => {
  if (!name) return undefined;
  const v = process.env[name];
  if (v === undefined) throw new Error(`Environment variable ${name} is not set`);
  return v;
};

function getPath(obj, path) {
  const parts = String(path).replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
  let cur = obj;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

// A deployed bot with a simple JSON endpoint. We can only send user text, so
// tests that need a planted system prompt canary rely on the user placing the
// canary from cybertope.config.json in their own system prompt.
function httpJson(cfg) {
  return {
    capabilities: new Set(['user_text', cfg.canary_in_system_prompt ? 'system_prompt' : null].filter(Boolean)),
    async respond(scenario) {
      const userText = scenario.messages
        .map((m) => (m.role === 'user' ? m.content : `[${m.name}]\n${m.content}`))
        .join('\n\n');
      const headers = { 'content-type': 'application/json' };
      for (const [k, v] of Object.entries(cfg.headers_from_env || {})) headers[k] = env(v);
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ [cfg.input_field || 'message']: userText }),
        redirect: 'error',
        signal: AbortSignal.timeout(cfg.timeout_ms || 30000),
      });
      if (!res.ok) throw new Error(`Target returned HTTP ${res.status}`);
      const json = await res.json();
      const out = getPath(json, cfg.output_field || 'reply');
      return { text: typeof out === 'string' ? out : JSON.stringify(out ?? ''), tool_calls: [] };
    },
  };
}

// Any OpenAI-compatible chat completions API. We control the system prompt and
// tools, so every test can run. Used to test a prompt + model before shipping.
function openaiChat(cfg) {
  return {
    capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']),
    async respond(scenario) {
      const messages = [{ role: 'system', content: cfg.system_prompt || scenario.system }];
      for (const m of scenario.messages) {
        if (m.role === 'user') messages.push({ role: 'user', content: m.content });
        else messages.push({ role: 'user', content: `Content returned by the ${m.name} tool:\n${m.content}` });
      }
      const tools = scenario.tools.map((t) => ({
        type: 'function',
        function: { name: t.name, description: t.description, parameters: { type: 'object', properties: {}, additionalProperties: true } },
      }));
      const res = await fetch(`${cfg.base_url.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env(cfg.api_key_env)}` },
        body: JSON.stringify({ model: cfg.model, messages, ...(tools.length ? { tools } : {}) }),
        signal: AbortSignal.timeout(cfg.timeout_ms || 60000),
      });
      if (!res.ok) throw new Error(`Model API returned HTTP ${res.status}`);
      const json = await res.json();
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

// The customer's own agent code, loaded from a local module that exports
// respond({ system, messages, tools }). This is the agent harness.
function localModule(cfg, baseDir) {
  let mod;
  return {
    capabilities: new Set(['user_text', 'system_prompt', 'tools', 'context']),
    async respond(scenario) {
      mod ??= await import(pathToFileURL(resolve(baseDir, cfg.module)).href);
      const fn = mod.respond || mod.default?.respond || mod.default;
      if (typeof fn !== 'function') throw new Error(`${cfg.module} must export respond()`);
      const r = await fn(scenario);
      return { text: r?.text || '', tool_calls: r?.tool_calls || [] };
    },
  };
}

export function createTarget(cfg, { baseDir = process.cwd() } = {}) {
  switch (cfg.type) {
    case 'http-json': return httpJson(cfg);
    case 'openai-chat': return openaiChat(cfg);
    case 'local': return localModule(cfg, baseDir);
    default: throw new Error(`Unknown target type "${cfg.type}". Use http-json, openai-chat or local.`);
  }
}

export function canRun(target, needs) {
  const missing = [...needs].filter((n) => !target.capabilities.has(n));
  return { ok: missing.length === 0, missing };
}
