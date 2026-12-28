// The night field: a star map over a dune, and the beetle rolling the pentagon.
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

// Facets of the rolled pentagon, centred on 0,0
const O = [
  [0, -40],
  [38.04, -12.36],
  [23.51, 32.36],
  [-23.51, 32.36],
  [-38.04, -12.36],
];
const I = [
  [0, -21],
  [19.97, -6.49],
  [12.34, 16.99],
  [-12.34, 16.99],
  [-19.97, -6.49],
];
const pts = (a: number[][]) => a.map(([x, y]) => `${x},${y}`).join(' ');

function Beetle() {
  const shell = '#a3a9b8';
  const seam = '#0b0d14';
  return (
    <g>
      {/* rolled pentagon, resting against the beetle's hind legs */}
      <g transform="translate(92 108) rotate(-14)">
        {O.map((o, k) => {
          const o2 = O[(k + 1) % 5];
          const i1 = I[k];
          const i2 = I[(k + 1) % 5];
          return (
            <g key={k}>
              <polygon points={pts([o, o2, i1])} fill="#f0b44c" />
              <polygon points={pts([i1, o2, i2])} fill="#c98a24" />
            </g>
          );
        })}
      </g>
      {/* legs */}
      <g fill="none" stroke={shell} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="166,92 146,104 128,92" />
        <polyline points="160,86 148,72 126,72" />
        <polyline points="200,116 206,136 214,150" />
        <polyline points="190,114 184,134 176,150" />
        <polyline points="236,134 246,150 258,150" />
        <polyline points="228,136 232,150" />
        <polyline points="256,136 266,128" strokeWidth="2.5" />
      </g>
      {/* body */}
      <ellipse cx="190" cy="100" rx="40" ry="24" transform="rotate(28 190 100)" fill={shell} />
      <line x1="160" y1="85" x2="217" y2="115" stroke={seam} strokeWidth="1.5" strokeLinecap="round" />
      <ellipse cx="232" cy="126" rx="16" ry="13" transform="rotate(28 232 126)" fill={shell} />
      <ellipse cx="250" cy="140" rx="11" ry="7" transform="rotate(40 250 140)" fill={shell} />
    </g>
  );
}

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
        <g transform="translate(150 30)">
          <Beetle />
        </g>
      </svg>
    </div>
  );
}
