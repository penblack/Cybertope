// CyberTope mark: the faceted pentagon, redrawn flat in two tones of one color.
// No glow, no gradient, so it holds up as a 16px favicon.

const OUTER = [
  [16.0, 2.3],
  [29.79, 12.32],
  [24.52, 28.53],
  [7.48, 28.53],
  [2.21, 12.32],
];
const INNER = [
  [16.0, 9.3],
  [23.13, 14.48],
  [20.41, 22.87],
  [11.59, 22.87],
  [8.87, 14.48],
];

const p = (pts: number[][]) => pts.map(([x, y]) => `${x},${y}`).join(' ');

// The mark's ten facets in its 32x32 box, for marks that place it inside another shape.
export function pentagonFacets(light = '#c9a47e', dark = '#9a6f45', darkOpacity = 1) {
  return OUTER.map((o, k) => {
    const o2 = OUTER[(k + 1) % 5];
    const i1 = INNER[k];
    const i2 = INNER[(k + 1) % 5];
    return (
      <g key={k}>
        <polygon points={p([o, o2, i1])} fill={light} />
        <polygon points={p([i1, o2, i2])} fill={dark} opacity={darkOpacity} />
      </g>
    );
  });
}

export function PentagonMark({
  size = 24,
  className = '',
  tone = 'lamp',
}: {
  size?: number;
  className?: string;
  tone?: 'lamp' | 'mono';
}) {
  const light = tone === 'lamp' ? '#c9a47e' : 'currentColor';
  const dark = tone === 'lamp' ? '#9a6f45' : 'currentColor';
  const facets = OUTER.map((o, k) => {
    const o2 = OUTER[(k + 1) % 5];
    const i1 = INNER[k];
    const i2 = INNER[(k + 1) % 5];
    return (
      <g key={k}>
        <polygon points={p([o, o2, i1])} fill={light} />
        <polygon points={p([i1, o2, i2])} fill={dark} opacity={tone === 'mono' ? 0.6 : 1} />
      </g>
    );
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label="CyberTope"
    >
      {facets}
    </svg>
  );
}
