import { Submission } from '../supabase/types';

import { validateEndpointUrl } from '../security/url';
import { decryptSecret } from '../security/secrets';

export { validateEndpointUrl };

function getNestedValue(obj: unknown, path: string): string {
  // Support dot notation and array indexing e.g. choices[0].message.content
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return '';
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : JSON.stringify(current);
}

function isAnthropicUrl(url: string): boolean {
  try { return new URL(url).hostname.includes('api.anthropic.com'); } catch { return false; }
}

export async function callEndpoint(
  submission: Pick<Submission, 'endpoint_url' | 'auth_type' | 'auth_value' | 'input_field' | 'output_field'>,
  prompt: string
): Promise<string | null> {
  const check = await validateEndpointUrl(submission.endpoint_url);
  if (!check.valid) return null;
  const anthropic = isAnthropicUrl(submission.endpoint_url);
  const authValue = decryptSecret(submission.auth_value);

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (anthropic) {
    if (authValue) headers['x-api-key'] = authValue;
    headers['anthropic-version'] = '2023-06-01';
  } else if (submission.auth_type === 'bearer' && authValue) {
    headers['Authorization'] = `Bearer ${authValue}`;
  } else if (submission.auth_type === 'api_key' && authValue) {
    headers['x-api-key'] = authValue;
  }

  const body = anthropic
    ? { model: 'claude-haiku-4-5-20251001', max_tokens: 1024, messages: [{ role: 'user', content: prompt }] }
    : { [submission.input_field]: prompt };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    const res = await fetch(submission.endpoint_url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: 'manual',
    });
    clearTimeout(timeout);

    if (!res.ok) return null;

    const json = await res.json();

    if (anthropic) {
      const text = (json as { content?: { text?: string }[] })?.content?.[0]?.text;
      return text ?? null;
    }

    return getNestedValue(json, submission.output_field) || null;
  } catch {
    return null;
  }
}
