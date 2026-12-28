'use client';

import { useEffect, useRef, useState } from 'react';

// The original beetle artwork. It rolls in once when the dune scrolls into view,
// and hops when tapped. Tap it three times and it gets a specimen label of its own.
export function BeetleHop() {
  const ref = useRef<HTMLButtonElement>(null);
  const [arrived, setArrived] = useState(false);
  const [hopping, setHopping] = useState(false);
  const [hops, setHops] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setArrived(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setArrived(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hop = () => {
    if (hopping) return;
    setHopping(true);
    setHops((h) => h + 1);
    setTimeout(() => setHopping(false), 460);
  };

  return (
    <div className="absolute bottom-[-10px] left-[12%]">
      <button
        ref={ref}
        type="button"
        onClick={hop}
        aria-label="The CyberTope beetle. Tap to make it hop."
        data-arrived={arrived ? '' : undefined}
        className="beetle block cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-lamp/60"
      >
        <span className={`block ${hopping ? 'beetle-hop' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/beetle-logo.png"
            alt=""
            className="pointer-events-none h-[88px] w-auto select-none sm:h-[102px]"
            style={{ transform: 'scaleX(-1) rotate(10deg)' }}
            draggable={false}
          />
        </span>
      </button>
      {hops >= 3 && (
        <div className="beetle-label pointer-events-none absolute bottom-[78px] left-[70%] whitespace-nowrap rounded-lg border border-lamp/40 bg-ink-800 px-3 py-2 font-mono text-[11px] leading-4 shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:bottom-[92px]">
          <span className="block text-lamp">Specimen CT-SC-1758</span>
          <span className="block text-fg-3">Scarabaeus · harmless</span>
        </div>
      )}
    </div>
  );
}
