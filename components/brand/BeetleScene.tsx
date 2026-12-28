// The night field: a star map over a dune, with the original beetle artwork on top.
// Dung beetles steer by the Milky Way; CyberTope's decoys are its pitfall traps.

const W = 1440;
const H = 220;

// Deterministic star field, so the page renders the same every time.
function stars(count: number) {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out: { x: number; y: number; r: number; o: number }[] = [];
  for (let i = 0; i < count; i++) {
    const band = i % 3 === 0; // a third of the stars sit along the Milky Way band
    const x = rand() * W;
    const y = band ? 40 + (x / W) * 60 + (rand() - 0.5) * 36 : rand() * 130;
    out.push({ x, y, r: rand() < 0.12 ? 1.4 : 0.8, o: 0.25 + rand() * 0.5 });
  }
  return out;
}

const STARS = stars(140);

export function BeetleScene() {
  return (
    <div className="relative" aria-hidden="true">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMax slice"
        className="block w-full h-[160px] sm:h-[220px]"
      >
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#eef0f5" opacity={s.o} />
        ))}
        <path
          d="M0,168 C220,150 420,196 640,176 C860,156 1080,190 1300,172 C1360,167 1410,168 1440,170 L1440,220 L0,220 Z"
          fill="#07080d"
        />
      </svg>
      {/* The original beetle artwork, rolling the pentagon along the dune */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/beetle-logo.png"
        alt=""
        className="pointer-events-none absolute bottom-[-10px] left-[12%] h-[88px] w-auto sm:h-[102px]"
        style={{ transform: 'scaleX(-1) rotate(10deg)' }}
      />
    </div>
  );
}
