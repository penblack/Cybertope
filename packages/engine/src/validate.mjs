// Checks a cybertope.config.json before a scan, so mistakes show up as clear messages
// instead of a failed run halfway through. Returns { errors: [], warnings: [] }.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { TARGET_TYPES } from './targets.mjs';

const isUrl = (s) => {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};
const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function validateConfig(cfg, { baseDir = process.cwd(), checkEnv = true } = {}) {
  const errors = [];
  const warnings = [];
  const t = cfg?.target;
  if (!t || typeof t !== 'object') return { errors: ['The config needs a "target" object.'], warnings };
  if (!TARGET_TYPES.includes(t.type)) {
    errors.push(`target.type must be one of ${TARGET_TYPES.join(', ')} (got ${JSON.stringify(t.type)}).`);
    return { errors, warnings };
  }
  if (!t.name) warnings.push('target.name is empty; reports will say "target".');

  const needEnv = (key) => {
    const name = t[key];
    if (!name) return;
    if (!ENV_NAME.test(name)) errors.push(`target.${key} should be the NAME of an environment variable, not a value (got something that looks like a value).`);
    else if (checkEnv && !process.env[name]) warnings.push(`Environment variable ${name} (target.${key}) is not set in this shell.`);
  };

  for (const k of ['timeout_ms', 'retries', 'max_tokens']) {
    if (t[k] !== undefined && !(Number.isInteger(t[k]) && t[k] >= 0)) errors.push(`target.${k} must be a whole number.`);
  }

  switch (t.type) {
    case 'http-json': {
      if (!isUrl(t.url)) errors.push('target.url must be an http(s) URL of your bot\'s chat endpoint.');
      else if (/your-bot\.example\.com/.test(t.url)) errors.push('target.url is still the example address. Point it at your bot.');
      else if (new URL(t.url).protocol === 'http:' && !/^(localhost|127\.|\[::1\])/.test(new URL(t.url).hostname)) {
        warnings.push('target.url uses plain http. Prompts and replies travel unencrypted.');
      }
      for (const [header, name] of Object.entries(t.headers_from_env || {})) {
        if (!ENV_NAME.test(String(name))) errors.push(`headers_from_env.${header} should name an environment variable.`);
        else if (checkEnv && !process.env[name]) warnings.push(`Environment variable ${name} (header ${header}) is not set in this shell.`);
      }
      if (t.headers && Object.keys(t.headers).some((h) => /authorization|api[-_]?key|token|cookie/i.test(h))) {
        errors.push('Put secrets in headers_from_env, not headers: config files get committed.');
      }
      if (t.canary_in_system_prompt && !/^CANARY-[0-9A-F]{8}$/.test(String(t.canary || ''))) {
        errors.push('canary_in_system_prompt is on but target.canary is missing or malformed. Run "cybertope init --force" for a new one.');
      }
      if (!t.canary_in_system_prompt) warnings.push('Prompt extraction tests are skipped until you plant the canary and set canary_in_system_prompt to true.');
      warnings.push('http-json targets can only receive text, so tool and document attacks are skipped. Use local, openai-chat or anthropic-messages to run all of them.');
      break;
    }
    case 'openai-chat': {
      if (!isUrl(t.base_url)) errors.push('target.base_url must be an http(s) URL, e.g. https://api.openai.com/v1.');
      if (!t.model || t.model === 'your-model-name') errors.push('target.model must name the model your agent uses.');
      if (!t.api_key_env) errors.push('target.api_key_env must name the environment variable that holds the API key.');
      needEnv('api_key_env');
      break;
    }
    case 'anthropic-messages': {
      if (!t.model) errors.push('target.model must name the Claude model your agent uses, e.g. claude-opus-5-6.');
      if (t.base_url && !isUrl(t.base_url)) errors.push('target.base_url must be an http(s) URL.');
      needEnv('api_key_env');
      break;
    }
    case 'local': {
      if (!t.module) errors.push('target.module must point at a file that exports respond().');
      else if (!existsSync(resolve(baseDir, t.module))) errors.push(`target.module ${t.module} does not exist (looked in ${baseDir}).`);
      break;
    }
  }

  if (t.system_prompt_file && t.system_prompt === undefined && !existsSync(resolve(baseDir, t.system_prompt_file))) {
    errors.push(`target.system_prompt_file ${t.system_prompt_file} does not exist.`);
  }
  if (cfg.concurrency !== undefined && !(Number.isInteger(cfg.concurrency) && cfg.concurrency >= 1 && cfg.concurrency <= 16)) {
    errors.push('concurrency must be a whole number from 1 to 16.');
  }
  return { errors, warnings };
}
