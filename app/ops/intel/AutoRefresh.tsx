'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

// Reloads the dashboard data every 30 seconds while the tab is open, with a pause switch
// so an open capture doesn't fold shut while you read it.
export function AutoRefresh({ seconds = 30, generatedAt }: { seconds?: number; generatedAt: string }) {
  const router = useRouter();
  const [paused, setPaused] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds, paused]);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, []);
  const age = Math.max(0, Math.round((Date.now() - new Date(generatedAt).getTime()) / 1000));
  return (
    <div className="flex items-center gap-3 text-xs text-fg-3">
      <span aria-live="polite">Updated {age < 5 ? 'just now' : age < 60 ? `${age}s ago` : `${Math.round(age / 60)} min ago`}</span>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        className="rounded-md border border-white/[0.08] px-2 py-1 transition-colors hover:border-white/[0.16] hover:text-fg"
      >
        {paused ? 'Resume updates' : 'Pause updates'}
      </button>
      <button type="button" onClick={() => router.refresh()} className="rounded-md border border-white/[0.08] px-2 py-1 transition-colors hover:border-white/[0.16] hover:text-fg">
        Refresh now
      </button>
    </div>
  );
}
