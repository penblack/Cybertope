'use client';

import { useState } from 'react';

// The footer dune. The beetle sits at the edge of the field; tap it and it hops.
// Tap it three times and it gets a specimen label of its own.

const W = 1440;
const H = 200;
function stars(count: number) {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, (_, i) => {
    const band = i % 3 === 0;
    const x = rand() * W;
    const y = band ? 30 + (x / W) * 60 + (rand() - 0.5) * 36 : rand() * 120;
    return { x, y, r: rand() < 0.12 ? 1.4 : 0.8, o: 0.2 + rand() * 0.5 };
  });
}
const STARS = stars(120);

export function FieldFooter() {
  const [hopping, setHopping] = useState(false);
  const [hops, setHops] = useState(0);

  const hop = () => {
    if (hopping) return;
    setHopping(true);
    setHops((h) => h + 1);
    setTimeout(() => setHopping(false), 420);
  };

  return (
    <div className="relative" aria-hidden={false}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMax slice"
        className="block h-[150px] w-full sm:h-[200px]"
        aria-hidden="true"
      >
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#efe8dc" opacity={s.o} />
        ))}
        <path
          d="M0,150 C220,134 420,176 640,158 C860,140 1080,172 1300,154 C1360,150 1410,151 1440,152 L1440,200 L0,200 Z"
          fill="#080706"
        />
      </svg>
      <div className="absolute bottom-[18px] left-[10%] sm:left-[12%]">
        <button
          type="button"
          onClick={hop}
          aria-label="The CyberTope beetle. Tap to make it hop."
          className="block cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/70"
        >
          <span className={`block ${hopping ? 'beetle-hop' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/beetle-bronze.webp"
              alt=""
              width={720}
              height={448}
              loading="lazy"
              className="pointer-events-none h-[56px] w-auto select-none sm:h-[66px]"
              style={{ transform: 'scaleX(-1) rotate(6deg)' }}
              draggable={false}
            />
          </span>
        </button>
        {hops >= 3 && (
          <div
            role="status"
            className="beetle-label pointer-events-none absolute bottom-[64px] left-[60%] whitespace-nowrap rounded-lg border border-lamp/40 bg-ink-800 px-3 py-2 font-mono text-[11px] leading-4 shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:bottom-[76px]"
          >
            <span className="block text-lamp">Specimen CT-SC-0001</span>
            <span className="block text-fg-3">Scarabaeus, harmless, very busy</span>
          </div>
        )}
      </div>
    </div>
  );
}
