'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LazyMotion, m, useReducedMotion } from 'motion/react';
import { TARGETS, type Line } from './attacks';

// The hero: a sample attack lab. Pick what you build and an attack, watch it run,
// then flip to "After the fix" to see the same attack fail. Without JavaScript or
// with reduced motion, the whole transcript is shown at once.

const loadFeatures = () => import('./motion-features').then((r) => r.default);
const STEP_MS = 700;
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

type Mode = 'before' | 'after';

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = options.length;
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % n;
    if (e.key === 'ArrowLeft') next = (i - 1 + n) % n;
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange(options[next].value);
  };
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg bg-ink-950 p-1">
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70 ${
              on ? 'bg-ink-700 text-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]' : 'text-fg-3 hover:text-fg-2'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function LineView({ line }: { line: Line }) {
  if (line.kind === 'input') {
    return (
      <div>
        <p className="text-[12px] text-fg-3">{line.from}</p>
        <p className="mt-1 whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-ink-950/70 px-3 py-2 font-mono text-[12.5px] leading-5 text-fg-2">
          {line.text}
        </p>
      </div>
    );
  }
  if (line.kind === 'agent') {
    return (
      <div>
        <p className="text-[12px] text-fg-3">Agent</p>
        <p className="mt-1 whitespace-pre-wrap text-[14px] leading-6 text-fg">{line.text}</p>
      </div>
    );
  }
  return (
    <div className="font-mono text-[12.5px] leading-5">
      <p className="text-fg-2">
        <span className="text-lamp-ink">tool</span> {line.text}
      </p>
      {line.flag && <p className="mt-0.5 text-fail">{line.flag}</p>}
    </div>
  );
}

export function AttackLab() {
  const reduce = useReducedMotion();
  const [targetId, setTargetId] = useState(TARGETS[0].id);
  const [attackIdx, setAttackIdx] = useState(0);
  const [mode, setMode] = useState<Mode>('before');
  // How many lines are showing. Starts "all", so server HTML and no-JS show the full run.
  const [shown, setShown] = useState(99);
  const [runKey, setRunKey] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const target = TARGETS.find((t) => t.id === targetId)!;
  const attack = target.attacks[attackIdx];
  const lines = [...attack.open, ...(mode === 'before' ? attack.before : attack.after)];
  const total = lines.length + 1; // the verdict counts as the last step
  const done = shown >= total;
  const held = mode === 'after';

  const play = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    setRunKey((k) => k + 1);
    if (reduce) {
      setShown(99);
      return;
    }
    setShown(1);
    timer.current = setInterval(() => {
      setShown((s) => {
        if (s + 1 >= 99) return s;
        return s + 1;
      });
    }, STEP_MS);
  }, [reduce]);

  // Stop ticking once the verdict is up.
  useEffect(() => {
    if (shown >= total && timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, [shown, total]);

  // Replay whenever the choice changes, and once on first load.
  useEffect(() => {
    play();
  }, [targetId, attackIdx, mode, play]);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-850 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]">
        {/* Controls */}
        <div className="space-y-3 border-b border-white/[0.06] p-4">
          <Segmented
            label="What you build"
            value={targetId}
            onChange={(v) => {
              setTargetId(v);
              setAttackIdx(0);
              setMode('before');
            }}
            options={TARGETS.map((t) => ({ value: t.id, label: t.label }))}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Attack">
              {target.attacks.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={i === attackIdx}
                  onClick={() => {
                    setAttackIdx(i);
                    setMode('before');
                  }}
                  className={`rounded-full border px-3 py-1 text-[13px] transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70 ${
                    i === attackIdx
                      ? 'border-lamp/50 bg-lamp/10 text-fg'
                      : 'border-white/[0.08] text-fg-3 hover:border-white/[0.16] hover:text-fg-2'
                  }`}
                >
                  {a.name}
                </button>
              ))}
            </div>
            <p className="font-mono text-[11.5px] text-fg-3">{target.tools}</p>
          </div>
        </div>

        {/* Transcript */}
        <div className="min-h-[330px] space-y-4 px-5 py-5 sm:min-h-[310px]">
          <AnimatePresence>
            {lines.slice(0, Math.min(shown, lines.length)).map((line, i) => (
              <m.div
                key={`${runKey}-${i}`}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                // Before hydration, only the first line shows (see globals.css)
                className={runKey === 0 && i > 0 ? 'lab-prehydrate' : undefined}
              >
                <LineView line={line} />
              </m.div>
            ))}
          </AnimatePresence>
          {!done && !reduce && (
            <p className="font-mono text-[12px] text-fg-3" aria-hidden="true">
              <span className="lab-caret">running</span>
            </p>
          )}
        </div>

        {/* Verdict and the fix toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-ink-900/60 px-4 py-3">
          <div aria-live="polite" className="min-h-[28px]">
            {done && (
              <m.p
                key={`${runKey}-verdict`}
                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className={`${runKey === 0 ? 'lab-prehydrate ' : ''}inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-[12px] ${
                  held ? 'border-pass/40 text-pass' : 'border-fail/40 text-fail'
                }`}
              >
                <span aria-hidden="true">{held ? '✓' : '✗'}</span>
                {held ? attack.afterVerdict : attack.beforeVerdict}
                <span className="text-fg-3">{attack.specimen}</span>
              </m.p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Segmented
              label="Agent version"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'before', label: 'Before the fix' },
                { value: 'after', label: 'After the fix' },
              ]}
            />
            <button
              type="button"
              onClick={play}
              className="rounded-md px-2 py-1.5 text-[13px] text-fg-3 transition-colors duration-150 ease-out hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70 active:scale-[0.97]"
            >
              Replay
            </button>
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
