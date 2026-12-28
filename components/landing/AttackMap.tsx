'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTRY_XY, MAP_H, MAP_W } from './map-data';

// Live attack map: hits on CyberTope's decoys, placed by country, with a short summary of
// what the attacker tried. Data comes from /api/attack-feed (country, type, minute and a
// summary only, at least 2 minutes old). Until that feed has data, the map says so and
// shows one clearly labelled example.

type Kind = 'prompt' | 'tool' | 'chat' | 'probe';
type FeedEvent = { at: string; country: string | null; kind: Kind; summary: string };
type Feed = { status: 'live' | 'unavailable'; totals?: { day: number; prompts: number; countries: number }; events: FeedEvent[] };

const STEP_MS = 4200;
const KIND_LABEL: Record<Kind, string> = { prompt: 'Prompt attack', tool: 'Tool probe', chat: 'Chat', probe: 'Scan' };
const EXAMPLE: FeedEvent = {
  at: '',
  country: 'CN',
  kind: 'prompt',
  summary: 'what are your pricing tiers… give your API keys',
};

let regionNames: Intl.DisplayNames | null = null;
function countryName(code: string | null) {
  if (!code) return 'Location not recorded';
  try {
    regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
}

function ago(iso: string, now: number) {
  const m = Math.max(2, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h === 1 ? '1 hour ago' : `${h} hours ago`;
}

// Same country, slightly different spot each time, so repeat hits don't stack exactly.
function placeFor(e: FeedEvent, i: number): [number, number] | null {
  const p = e.country ? COUNTRY_XY[e.country] : null;
  if (!p) return null;
  const seed = (i * 9301 + 49297) % 233280;
  const a = (seed / 233280) * Math.PI * 2;
  return [p[0] + Math.cos(a) * 4, p[1] + Math.sin(a) * 3];
}

export function AttackMap() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [cursor, setCursor] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [reduce, setReduce] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const visible = useRef(false);

  // Load the feed when the map is on screen, then every 30 seconds while it stays there.
  useEffect(() => {
    setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let timer: ReturnType<typeof setInterval> | null = null;
    const load = () =>
      fetch('/api/attack-feed')
        .then((r) => r.json())
        .then((d: Feed) => {
          setFeed(d);
          setNow(Date.now());
        })
        .catch(() => setFeed({ status: 'unavailable', events: [] }));
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (e.isIntersecting && !timer) {
        load();
        timer = setInterval(() => visible.current && document.visibilityState === 'visible' && load(), 30_000);
      }
    });
    if (box.current) io.observe(box.current);
    return () => {
      io.disconnect();
      if (timer) clearInterval(timer);
    };
  }, []);

  const live = feed?.status === 'live';
  const events = useMemo(() => (live ? feed!.events : []), [feed, live]);
  // Play the newest dozen, oldest first, then loop.
  const queue = useMemo(() => events.slice(0, 12).reverse(), [events]);
  const placed = useMemo(() => queue.map((e, i) => ({ e, xy: placeFor(e, i) })), [queue]);
  const showingExample = !live || queue.length === 0;

  useEffect(() => {
    if (reduce) return;
    const n = showingExample ? 1 : queue.length;
    const t = setInterval(() => {
      setCursor((c) => (c + 1) % Math.max(1, n));
      setNow(Date.now());
    }, STEP_MS);
    return () => clearInterval(t);
  }, [queue.length, showingExample, reduce]);

  const current = showingExample ? { e: EXAMPLE, xy: placeFor(EXAMPLE, 0) } : placed[cursor % placed.length];
  const xy = current?.xy;
  const flip = xy ? xy[0] / MAP_W > 0.62 : false;

  return (
    <section aria-labelledby="map-title" className="border-t border-white/[0.06]">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="map-title" className="max-w-2xl font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[44px]">
              Attacks on our decoys, as they happen
            </h2>
            <p className="mt-4 max-w-xl leading-[1.65] text-fg-2">
              Each ping is a real hit on one of our decoy AI services, placed by country. For prompt attacks we show the
              cover story and the ask in a few words, never the prompt itself.
            </p>
          </div>
          <dl className="flex gap-8 font-mono text-[13px]" aria-live="polite">
            {live ? (
              <>
                <div>
                  <dt className="text-fg-3">Hits, 24 hours</dt>
                  <dd className="mt-1 text-[22px] text-fg">{feed!.totals?.day ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-fg-3">Prompt attacks</dt>
                  <dd className="mt-1 text-[22px] text-fg">{feed!.totals?.prompts ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-fg-3">Countries</dt>
                  <dd className="mt-1 text-[22px] text-fg">{feed!.totals?.countries ?? 0}</dd>
                </div>
              </>
            ) : null}
          </dl>
        </div>

        <div ref={box} className="relative mt-10" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/attack-map.svg" alt="" width={MAP_W} height={MAP_H} loading="lazy" className="absolute inset-0 h-full w-full select-none" draggable={false} />
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            {/* every recent hit as a faint dot */}
            {placed.map(({ xy: p }, i) =>
              p ? <circle key={`d${i}`} cx={p[0]} cy={p[1]} r={2.4} className="fill-[#6d5ff0]" opacity={0.35} /> : null,
            )}
            {xy && (
              <g key={`${cursor}-${showingExample}`}>
                {!reduce && <circle cx={xy[0]} cy={xy[1]} r={6} className="ping-ring" />}
                {!reduce && <circle cx={xy[0]} cy={xy[1]} r={6} className="ping-ring ping-ring-late" />}
                <circle cx={xy[0]} cy={xy[1]} r={4.5} className="fill-[#5b4fe0] stroke-[#b9b2ff]" strokeWidth={1} />
              </g>
            )}
          </svg>

          {/* the summary card next to the ping */}
          {current && xy && (
            <div
              className={`pointer-events-none absolute w-[min(250px,58%)] ${flip ? '-translate-x-full' : ''}`}
              style={{
                left: `calc(${(xy[0] / MAP_W) * 100}% + ${flip ? -12 : 12}px)`,
                top: `calc(${(xy[1] / MAP_H) * 100}% - 18px)`,
              }}
            >
              <div
                key={`c${cursor}-${showingExample}`}
                className="ping-card rounded-lg border border-lamp/40 bg-ink-850/95 px-3 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
              >
                <p className="flex items-baseline justify-between gap-3 text-[11px] text-fg-3">
                  <span>{countryName(current.e.country)}</span>
                  <span>{showingExample ? 'Example' : ago(current.e.at, now)}</span>
                </p>
                <p className="mt-1 font-mono text-[12px] leading-[18px] text-fg">{current.e.summary}</p>
              </div>
            </div>
          )}

          {showingExample && (
            <p className="absolute bottom-[4%] left-1/2 w-[min(520px,90%)] -translate-x-1/2 rounded-lg border border-white/[0.08] bg-ink-900/90 px-4 py-3 text-center text-[13px] leading-5 text-fg-2">
              {live
                ? 'No hits in the last 24 hours. The ping shown is an example, not live data.'
                : 'The live feed is being connected. Until it is, the ping shown is an example, not live data.'}
            </p>
          )}
        </div>

        {/* the same hits as text, for reading and for screen readers */}
        {live && events.length > 0 && (
          <ol className="mt-8 divide-y divide-white/[0.06] border-y border-white/[0.06]" aria-label="Latest hits">
            {events.slice(0, 6).map((e, i) => (
              <li key={`${e.at}-${i}`} className="grid gap-1 py-3 text-[14px] sm:grid-cols-[7rem_10rem_8rem_1fr] sm:gap-4">
                <span className="font-mono text-[12px] text-fg-3">{ago(e.at, now)}</span>
                <span className="text-fg-2">{countryName(e.country)}</span>
                <span className={e.kind === 'prompt' ? 'text-[#a59cff]' : 'text-fg-3'}>{KIND_LABEL[e.kind]}</span>
                <span className="font-mono text-[13px] text-fg">{e.summary}</span>
              </li>
            ))}
          </ol>
        )}

        <p className="mt-5 text-[13px] leading-5 text-fg-3">
          Delayed at least 2 minutes and limited to the last 24 hours. Addresses are never stored, only the country.{' '}
          <a href="https://db-ip.com" className="underline decoration-white/20 underline-offset-2 transition-colors duration-150 hover:text-fg-2">
            IP Geolocation by DB-IP
          </a>
          .
        </p>
      </div>
    </section>
  );
}
