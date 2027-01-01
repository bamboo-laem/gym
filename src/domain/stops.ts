import { round } from './session';
import { MAX_WEIGHT } from './training';

/** With fewer weights than this, too little is known about a machine. */
const ENOUGH = 3;
/** Nearer than this, two weights are one plate, typed or labelled differently. Plates are usually 4.5 to 5 kg apart. */
const SAME_PLATE = 2.25;
/** Plates 4.5 to 5 kg apart can look 6 apart when one is logged a little off. In a wider gap there may be a plate that was never used. */
const WIDEST = 6.5;
/** How many plain steps follow the lowest and the highest stop. */
const REACH = 60;

/**
 * The weights that a machine is known to have: the ones used on it, and between and beyond those the ones used on at
 * least two other machines of the same gym, as machines of one make share their plates. Empty when too little is known.
 */
export function stopsOf(own: readonly number[], others: readonly (readonly number[])[]): number[] {
  const stops = [...new Set(own)];
  if (stops.length < ENOUGH) return [];
  const uses = new Map<number, number>();
  for (const machine of others) for (const weight of new Set(machine)) uses.set(weight, (uses.get(weight) ?? 0) + 1);
  const shared = [...uses].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  for (const [weight] of shared) if (stops.every((stop) => Math.abs(stop - weight) > SAME_PLATE)) stops.push(weight);
  return stops.sort((a, b) => a - b);
}

/** Every notch of the wheel: the stops, with plain steps wherever a weight could be missing. The weight itself is always there. */
export function notchesOf(stops: readonly number[], weight: number, step: number): number[] {
  const known = [...new Set([...stops, weight])].sort((a, b) => a - b);
  const values = new Set(known);
  const fill = (from: number, to: number) => { for (let i = Math.floor(from / step) + 1; i * step < to; i++) values.add(round(i * step)); };
  known.forEach((value, i) => { if (i > 0 && value - known[i - 1]! > WIDEST) fill(known[i - 1]!, value); });
  const low = Math.max(0, known[0]! - REACH * step);
  values.add(round(low));
  fill(low, known[0]!);
  fill(known.at(-1)!, Math.min(MAX_WEIGHT, known.at(-1)! + REACH * step));
  return [...values].sort((a, b) => a - b);
}
