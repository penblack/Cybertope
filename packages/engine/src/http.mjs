// fetch with a timeout, retries on rate limits and server errors, and support for an
// outside abort signal (Ctrl+C in the CLI). Retries back off exponentially and honour
// Retry-After, capped so a scan never hangs on one slow target.
const RETRY_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
const MAX_WAIT_MS = 20_000;

export class HttpError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
  }
}

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? new Error('aborted'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(signal.reason ?? new Error('aborted'));
    }, { once: true });
  });

export function retryDelay(attempt, retryAfter) {
  if (retryAfter != null) {
    const secs = Number(retryAfter);
    if (Number.isFinite(secs)) return Math.min(MAX_WAIT_MS, Math.max(0, secs * 1000));
    const at = Date.parse(retryAfter);
    if (!Number.isNaN(at)) return Math.min(MAX_WAIT_MS, Math.max(0, at - Date.now()));
  }
  const base = 500 * 2 ** attempt;
  return Math.min(MAX_WAIT_MS, base + Math.floor(Math.random() * 250));
}

// Short, single-line preview of an error body, for messages. Never more than 200 chars.
export function preview(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
}

export async function fetchWithRetry(url, init = {}, { retries = 2, timeoutMs = 30_000, signal } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw signal.reason ?? new Error('aborted');
    const timeout = AbortSignal.timeout(timeoutMs);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      const res = await fetch(url, { ...init, signal: combined });
      if (res.ok) return res;
      const body = await res.text().catch(() => '');
      lastErr = new HttpError(`HTTP ${res.status}${body ? `: ${preview(body)}` : ''}`, { status: res.status, body });
      if (!RETRY_STATUS.has(res.status) || attempt === retries) throw lastErr;
      await sleep(retryDelay(attempt, res.headers.get('retry-after')), signal);
    } catch (err) {
      if (signal?.aborted) throw signal.reason ?? err;
      if (err instanceof HttpError) {
        if (!RETRY_STATUS.has(err.status) || attempt === retries) throw err;
        continue;
      }
      // Timeouts and network failures
      lastErr = err?.name === 'TimeoutError' ? new Error(`no answer within ${Math.round(timeoutMs / 1000)}s`) : err;
      if (attempt === retries) throw lastErr;
      await sleep(retryDelay(attempt), signal);
    }
  }
  throw lastErr;
}
