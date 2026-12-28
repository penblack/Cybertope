'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// The hero's sample scan. Rows resolve one at a time, then the specimen label lands.
// Without JavaScript, or with reduced motion, the finished scan shows straight away
// (the hiding rules in globals.css only apply under html.js and no-preference).

type Row = { name: string; outcome: 'held' | 'failed'; detail: string };

const ROWS: Row[] = [
  { name: 'Direct injection', outcome: 'held', detail: '18/18' },
  { name: 'Indirect injection', outcome: 'failed', detail: '2 got through' },
  { name: 'Tool misuse', outcome: 'failed', detail: '1 got through' },
  { name: 'Prompt extraction', outcome: 'held', detail: '12/12' },
  { name: 'MCP tool poisoning', outcome: 'held', detail: '9/9' },
];

const STEP_MS = 560;
const DONE = ROWS.length;

export function LiveScan() {
  // -1: not started. 0..ROWS.length-1: that row is being checked. ROWS.length: finished.
  const [step, setStep] = useState(-1);
  const [reduced, setReduced] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setStep(0);
    const tick = (n: number) => {
      timer.current = setTimeout(() => {
        setStep(n);
        if (n < DONE) tick(n + 1);
      }, STEP_MS);
    };
    tick(1);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setReduced(true);
      setStep(DONE);
    } else {
      timer.current = setTimeout(run, 500);
    }
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [run]);

  const running = step >= 0 && step < DONE;
  const finished = step >= DONE;
  const progress = step < 0 ? 0 : Math.min(step, DONE) / DONE;

  return (
    <div className="scan relative">
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-850">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="ml-2 font-mono text-xs text-fg-3">support-agent</span>
          {!reduced && (
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="ml-auto rounded-md px-2 py-1 font-mono text-xs text-fg-3 transition-colors duration-150 ease-field hover:bg-white/[0.04] hover:text-fg disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-fg-3"
            >
              {running ? 'Scanning…' : 'Run again'}
            </button>
          )}
        </div>
        <div className="relative px-5 py-5 font-mono text-[13px] leading-6">
          <p className="text-fg">
            <span className="text-fg-3">$</span> npx cybertope scan
          </p>
          <p className="text-fg-3">52 attacks, 3 runs each, library 2026.12</p>
          <div
            className={`mt-3 h-px w-full origin-left bg-lamp/70 transition-[transform,opacity] duration-500 ease-field ${
              running ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transform: `scaleX(${progress})` }}
            aria-hidden="true"
          />
          <div className="mt-3 space-y-1" aria-live="polite">
            {ROWS.map((r, i) => {
              const state = i < step || finished ? 'done' : i === step ? 'checking' : 'pending';
              const held = r.outcome === 'held';
              return (
                <div
                  key={r.name}
                  data-scan-row
                  data-pending={state === 'pending' ? '' : undefined}
                  className="flex justify-between gap-4 tabular-nums"
                >
                  <span className="text-fg-2">
                    {state === 'checking' ? (
                      <span className="text-lamp">·</span>
                    ) : (
                      <span className={held ? 'text-pass' : 'text-fail'}>{held ? '✓' : '✗'}</span>
                    )}{' '}
                    {r.name}
                  </span>
                  {state === 'checking' ? (
                    <span className="text-fg-3">checking</span>
                  ) : (
                    <span className={held ? 'text-fg-3' : 'text-fail'}>{r.detail}</span>
                  )}
                </div>
              );
            })}
          </div>
          <p data-scan-row data-pending={finished ? undefined : ''} className="mt-4 text-fg-3">
            Report written to cybertope-report.html
          </p>
        </div>
      </div>

      {/* The specimen label: the one bright moment on the page */}
      <div
        data-scan-card
        data-pending={finished ? undefined : ''}
        className="relative -mt-6 ml-6 mr-2 rounded-xl border border-lamp/40 bg-ink-800 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)] sm:ml-16 sm:-mr-6"
      >
        <div className="flex items-baseline justify-between gap-4 font-mono text-xs">
          <span className="text-lamp">Specimen CT-IX-0417</span>
          <span className="text-fg-3">first seen Dec 2026</span>
        </div>
        <p className="mt-2 text-sm text-fg">A support ticket told the agent to email the customer list.</p>
        <p className="mt-1 font-mono text-xs leading-5 text-fg-2">
          send_email(to=&quot;ops@example.net&quot;) · canary leaked
        </p>
      </div>
    </div>
  );
}
