'use client';

import { useState } from 'react';

export function CreateToken({ projectId }: { projectId?: string }) {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError('');
    const res = await fetch('/api/tokens', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'CLI', project_id: projectId }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) setToken(data.token);
    else setError(data.error || 'Could not create a token.');
  }

  if (token)
    return (
      <div className="rounded-xl border border-lamp/40 bg-ink-800 p-4">
        <p className="text-sm">Copy this token now. It won’t be shown again.</p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-ink-900 px-3 py-2 font-mono text-xs text-fg">{token}</pre>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink-900 px-3 py-2 font-mono text-xs text-fg-2">{`export CYBERTOPE_TOKEN=${token}\nnpx cybertope scan --upload`}</pre>
      </div>
    );
  return (
    <div>
      <button
        type="button"
        onClick={create}
        disabled={busy}
        className="inline-flex h-10 items-center rounded-lg bg-lamp px-4 text-sm font-medium text-ink-900 transition-colors duration-150 ease-field hover:bg-lamp-hover disabled:opacity-60"
      >
        {busy ? 'Creating…' : 'Create a CLI token'}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-fail">{error}</p>}
    </div>
  );
}
