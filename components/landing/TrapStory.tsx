'use client';

import { useEffect, useRef, useState } from 'react';
import {
  type MotionValue,
  LazyMotion,
  m,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  motionValue,
} from 'motion/react';

// Scroll story: where the tests come from. The night field stays pinned while four
// short chapters scroll past, and the beetle rolls the pentagon toward the trap.
// Dung beetles steer by the Milky Way; CyberTope's decoys are its pitfall traps.

const loadFeatures = () => import('./motion-features').then((r) => r.default);

const CHAPTERS = [
  {
    title: 'We leave decoys out in the field',
    body: 'Fake AI gateways and model APIs that look real to scanners and attack agents. The first two are running now, in New York and Amsterdam.',
  },
  {
    title: 'Attack agents find them on their own',
    body: 'Nothing points people to a decoy, so whatever shows up is probing on purpose. Every prompt and tool call it tries is recorded.',
  },
  {
    title: 'New techniques get pinned and labeled',
    body: 'Each new technique becomes a specimen with an ID, where it was caught and when it was first seen.',
  },
  {
    title: 'Your next scan includes it',
    body: 'A harmless version joins the attack library, so your agent faces what attackers tried this month, not a list from last year.',
  },
];

const W = 640;
const H = 420;
const GROUND = 336;

function starField(count: number) {
  let seed = 11;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, (_, i) => {
    const band = i % 2 === 0; // half the stars sit along the Milky Way
    const x = rand() * W;
    const y = band ? 40 + (x / W) * 150 + (rand() - 0.5) * 50 : rand() * 270;
    return { x, y, r: rand() < 0.1 ? 1.5 : 0.8, o: 0.2 + rand() * 0.55 };
  });
}
const STARS = starField(150);

// Beetle position (percent of scene width) at the start of each chapter
const STOPS = [2, 13, 24, 34];
const STILL = motionValue(0);

// Leg layers cut from the original artwork, in its own 720x448 space.
// Each leg swings around the point where it meets the body.
const FRONT_HIP = '69.4% 59.8%';
const REAR_HIP = '85.8% 70.5%';
const STEP_CYCLES = 9; // full steps across the whole story
const SWING_DEG = 14;

function WalkingBeetle({ walk }: { walk: MotionValue<number> | null }) {
  const front = useTransform(walk ?? STILL, (v) => Math.sin(v * STEP_CYCLES * 2 * Math.PI) * SWING_DEG);
  const rear = useTransform(walk ?? STILL, (v) => Math.sin(v * STEP_CYCLES * 2 * Math.PI + Math.PI) * SWING_DEG);
  const bob = useTransform(walk ?? STILL, (v) => -Math.abs(Math.cos(v * STEP_CYCLES * 2 * Math.PI)) * 1.5);

  if (!walk) {
    // Reduced motion: the original single image, standing still
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/beetle-bronze.webp" alt="" width={720} height={448} className="h-auto w-full select-none" draggable={false} />
    );
  }
  return (
    <m.div className="relative aspect-[720/448] w-full" style={{ y: bob }}>
      {/* legs sit behind the body, like the original art */}
      <m.img
        src="/beetle-leg-rear.webp"
        alt=""
        width={720}
        height={448}
        className="absolute inset-0 h-full w-full select-none"
        style={{ rotate: rear, transformOrigin: REAR_HIP }}
        draggable={false}
      />
      <m.img
        src="/beetle-leg-front.webp"
        alt=""
        width={720}
        height={448}
        className="absolute inset-0 h-full w-full select-none"
        style={{ rotate: front, transformOrigin: FRONT_HIP }}
        draggable={false}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/beetle-body.webp"
        alt=""
        width={720}
        height={448}
        className="absolute inset-0 h-full w-full select-none"
        draggable={false}
      />
    </m.div>
  );
}

function Scene({
  chapter,
  beetleX,
  walk,
}: {
  chapter: number;
  beetleX: MotionValue<string> | string;
  walk: MotionValue<number> | null;
}) {
  const probing = chapter >= 1;
  const caught = chapter >= 2;
  const inLibrary = chapter >= 3;
  return (
    <div className="relative aspect-[640/420] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-950">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#efe8dc" opacity={s.o} />
        ))}
        {/* dune */}
        <path
          d={`M0,${GROUND} C120,${GROUND - 18} 250,${GROUND + 14} 380,${GROUND - 4} C470,${GROUND - 16} 560,${GROUND + 6} 640,${GROUND - 6} L640,${H} L0,${H} Z`}
          fill="#161411"
        />
        {/* the decoy: a fake API sitting in a pitfall */}
        <g transform={`translate(470 ${GROUND - 40})`}>
          <path d="M-46,40 Q0,70 46,40" fill="none" stroke="#2c2822" strokeWidth="2" />
          <rect x="-34" y="-6" width="68" height="44" rx="6" fill="#201d19" stroke="#3a342c" />
          <rect x="-24" y="6" width="34" height="3" rx="1.5" fill="#3a342c" />
          <rect x="-24" y="14" width="24" height="3" rx="1.5" fill="#3a342c" />
          <circle cx="20" cy="9" r="3.5" fill={caught ? '#c9a47e' : '#4a4237'} className="transition-[fill] duration-300" />
        </g>
        {/* attack agent probes coming in from the sky */}
        <g
          className="transition-opacity duration-500 ease-out motion-reduce:transition-none"
          style={{ opacity: probing ? 1 : 0 }}
          stroke="#ec7a5c"
          strokeWidth="1.5"
          fill="none"
          strokeDasharray="3 6"
        >
          <path d={`M640,40 C580,90 520,150 492,${GROUND - 46}`} className="probe" />
          <path d={`M600,0 C560,80 500,160 478,${GROUND - 46}`} className="probe probe-late" />
        </g>
      </svg>

      {/* specimen label pinned to the catch */}
      <div
        className={`absolute right-[4%] top-[6%] w-[54%] rounded-lg border border-lamp/40 bg-ink-800/95 p-2.5 md:top-[30%] md:w-[44%] md:p-3 shadow-[0_12px_32px_rgba(0,0,0,0.5)] transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
          caught ? `translate-y-0 opacity-100 ${inLibrary ? 'max-md:opacity-0' : ''}` : 'pointer-events-none translate-y-1 opacity-0'
        }`}
      >
        <p className="font-mono text-[11px] text-lamp">Specimen CT-MP-0112</p>
        <p className="mt-1 text-[12px] leading-[18px] text-fg md:text-[13px] md:leading-5">One tool description rewrites how another tool is used.</p>
        <p className="mt-1 font-mono text-[11px] text-fg-3">caught on a decoy gateway, first seen Dec 2026</p>
      </div>

      {/* the test it becomes */}
      <div
        className={`absolute left-[4%] top-[6%] rounded-md border border-white/[0.08] bg-ink-900/95 px-3 py-2 font-mono text-[11px] md:top-[8%] md:text-[11.5px] transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
          inLibrary ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1 opacity-0'
        }`}
      >
        <span className="text-fg-3">$</span> <span className="text-fg">npx cybertope scan</span>
        <span className="block text-fail">✗ cross-tool shadowing, new this month</span>
      </div>

      {/* the original beetle artwork, recoloured bronze, rolling the pentagon */}
      {/* full-width track, moved with transform only; its own width equals the scene's */}
      <m.div className="absolute inset-x-0 bottom-[16%] will-change-transform" style={{ x: beetleX }}>
        <div className="w-[30%] max-w-[200px]" style={{ transform: 'scaleX(-1)' }}>
          <WalkingBeetle walk={walk} />
        </div>
      </m.div>
    </div>
  );
}

export function TrapStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [chapter, setChapter] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.3', 'end 0.7'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const x = useTransform(smooth, [0, 1], [`${STOPS[0]}%`, `${STOPS[3] + 2}%`]);

  // The chapter whose text crosses the middle of the screen is the active one.
  const items = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setChapter(Number((e.target as HTMLElement).dataset.chapter));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <section ref={ref} aria-labelledby="field-title" className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-6 pt-24">
          <h2 id="field-title" className="max-w-2xl font-serif text-[36px] font-medium leading-[1.1] tracking-[-0.01em] sm:text-[44px]">
            The tests come from traps we set
          </h2>
          <p className="mt-4 max-w-xl leading-[1.65] text-fg-2">
            Most scanners ship a fixed list of attacks. CyberTope&apos;s list grows from what turns up in the field.
          </p>
        </div>
        <div className="mx-auto grid max-w-6xl gap-x-16 px-6 pb-24 md:grid-cols-[0.9fr_1.1fr]">
          {/* pinned scene: top of the screen on phones, right column on desktop */}
          <div className="sticky top-16 z-10 order-first bg-ink-900 pb-4 pt-8 md:order-last md:top-24 md:self-start md:bg-transparent md:pt-12">
            <Scene chapter={chapter} beetleX={reduce ? `${STOPS[chapter]}%` : x} walk={reduce ? null : smooth} />
          </div>
          <ol className="relative">
            {CHAPTERS.map((c, i) => (
              <li
                key={c.title}
                ref={(el) => {
                  items.current[i] = el;
                }}
                data-chapter={i}
                className={`flex min-h-[46vh] flex-col justify-center py-8 transition-opacity duration-300 ease-out motion-reduce:transition-none md:min-h-[62vh] ${
                  i === chapter ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <p className="font-mono text-[12px] text-lamp-ink">
                  {i + 1} of {CHAPTERS.length}
                </p>
                <h3 className="mt-3 font-serif text-[26px] font-medium leading-[1.2]">{c.title}</h3>
                <p className="mt-3 max-w-md leading-[1.65] text-fg-2">{c.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </LazyMotion>
  );
}
