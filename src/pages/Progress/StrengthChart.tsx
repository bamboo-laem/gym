import { useState } from 'react';
import { useToday } from '../../app/useToday';
import { dayText, num } from '../../components/text';
import { useWidth } from '../../components/useWidth';
import { labelsThatFit, ticksFor } from '../../domain/scale';
import type { StrengthPoint, Trend } from '../../domain/strength';
import styles from './chart.module.css';

const HEIGHT = 276;
const TOP = 22;
const BOTTOM = 58;
const LEFT = 32;
/** Room for half of the last label. */
const RIGHT = 32;
const BAND_POINTS = 16;

interface Props {
  points: StrengthPoint[];
  trend: Trend | null;
  /** Whether any weight was used, so that a point is a weight and not reps. */
  loaded: boolean;
}

/** The estimate of each workout, with the trend and how far off it may be. A tap on a point names its set. */
export function StrengthChart({ points, trend, loaded }: Props) {
  const [box, width] = useWidth<HTMLDivElement>();
  const today = useToday();
  const [picked, setPicked] = useState<number | null>(null);
  const from = points[0]!.at;
  const to = points.at(-1)!.at;
  const last = points.length - 1;
  const x = (at: number) => (from === to ? (LEFT + width - RIGHT) / 2 : LEFT + ((at - from) / (to - from)) * (width - LEFT - RIGHT));

  const times = Array.from({ length: BAND_POINTS + 1 }, (_, i) => from + ((to - from) * i) / BAND_POINTS);
  const edge = (sign: 1 | -1) => times.map((at) => [at, trend!.valueAt(at) + sign * trend!.errorAt(at)] as const);
  const band = trend ? { upper: edge(1), lower: edge(-1) } : null;
  const values = points.map(({ value }) => value);
  // A very uncertain band may leave the chart. The points decide the scale, or they would be squashed flat.
  const ticks = ticksFor(Math.min(...values), Math.max(...values));
  const low = ticks[0]!;
  const high = ticks.at(-1)!;
  const y = (value: number) => TOP + ((high - value) / (high - low)) * (HEIGHT - TOP - BOTTOM);
  const path = (list: readonly (readonly [number, number])[]) => list.map(([at, value]) => `${x(at).toFixed(1)} ${y(value).toFixed(1)}`).join('L');

  const xs = points.map(({ at }) => x(at));
  const wanted = [picked ?? last, last, 0, ...points.keys()];
  const dates = labelsThatFit(xs, 58, wanted);

  /** Above a peak and below a dip, away from the line. */
  const labelBelow = (i: number) => {
    const around = [values[i - 1], values[i + 1]].filter((value) => value !== undefined);
    return around.length > 0 && around.reduce((a, b) => a + b, 0) / around.length > values[i]!;
  };

  // Labels above the line cannot touch the ones below it, so each side has its own room.
  const names = new Set([true, false].flatMap((side) => [...labelsThatFit(xs, 46, wanted.filter((i) => labelBelow(i) === side))]));

  return (
    <div ref={box} className={styles.box} style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" className={styles.chart}
          aria-label={points.map(({ at, value }) => `${dayText(at, today)}: ${num(Math.round(value * 10) / 10)}`).join(', ')}
          onPointerDown={(e) => {
            const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
            setPicked(xs.reduce((best, place, i) => (Math.abs(place - at) < Math.abs(xs[best]! - at) ? i : best), 0));
          }}>
          <clipPath id="strength-plot"><rect x={LEFT} y={TOP - 14} width={width - LEFT} height={HEIGHT - TOP - BOTTOM + 28} /></clipPath>
          {ticks.map((tick) => (
            <g key={tick}>
              <path className={styles.grid} d={`M${LEFT} ${y(tick)}H${width}`} />
              <text x={LEFT - 8} y={y(tick) + 4} textAnchor="end">{num(tick)}</text>
            </g>
          ))}
          {band && <path className={styles.band} clipPath="url(#strength-plot)" d={`M${path(band.upper)}L${path(band.lower.toReversed())}Z`} />}
          {trend && <path className={styles.trend} clipPath="url(#strength-plot)" d={`M${path([[from, trend.valueAt(from)], [to, trend.valueAt(to)]])}`} />}
          <path className={styles.line} d={`M${path(points.map(({ at, value }) => [at, value]))}`} />
          {points.map(({ at, value, best }, i) => (
            <g key={i} className={i === (picked ?? last) ? styles.chosen : undefined}>
              <circle className={i === last ? styles.now : styles.dot} cx={x(at)} cy={y(value)} r={i === last ? 7 : i === picked ? 6 : 4.5} />
              {names.has(i) && (
                <text className={styles.halo} x={x(at) + (i === 0 && last > 0 ? 6 : 0)} y={y(value) + (labelBelow(i) ? 25 : -13)} textAnchor={i === 0 && last > 0 ? 'start' : 'middle'}>{loaded ? `${num(best.weight)}×${best.reps}` : best.reps}</text>
              )}
              {dates.has(i) && <text x={x(at)} y={HEIGHT - 12} textAnchor="middle">{dayText(at, today)}</text>}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
