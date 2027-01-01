const WIDTH = 60;
const HEIGHT = 28;
const EDGE = 5;

/** The shape of a history without its numbers, for a list. The words beside it say the same. */
export function Sparkline({ values, isRising }: { values: number[]; isRising: boolean }) {
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const places = values.map((value, i) => [
    EDGE + (i / (values.length - 1)) * (WIDTH - 2 * EDGE),
    range === 0 ? HEIGHT / 2 : HEIGHT - EDGE - ((value - low) / range) * (HEIGHT - 2 * EDGE),
  ] as const);
  const [x, y] = places.at(-1)!;
  const color = isRising ? 'var(--accent)' : 'var(--text-2)';
  return (
    <svg width={WIDTH} height={HEIGHT} aria-hidden>
      <polyline points={places.map((place) => place.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x} cy={y} r={3.5} fill={color} />
    </svg>
  );
}
