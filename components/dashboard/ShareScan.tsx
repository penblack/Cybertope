'use client';

import { useState } from 'react';

export function ShareScan({ scanId }: { scanId: string }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    setError('');
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scan_id: scanId, show_evidence: false, expires_days: 90 }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) setUrl(data.url);
    else setError(data.error || 'Could not create the link.');
  }

  if (url)
    return (
      <a href={url} className="font-mono text-xs text-lamp underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
        Open share link
      </a>
    );
  return (
    <span>
      <button type="button" onClick={share} disabled={busy} className="text-xs text-fg-2 transition-colors duration-150 hover:text-fg disabled:opacity-50">
        {busy ? 'Making link…' : 'Share report'}
      </button>
      {error && <span className="ml-2 text-xs text-fail">{error}</span>}
    </span>
  );
}
