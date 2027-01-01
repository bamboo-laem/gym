import { num, plural } from '../../components/text';
import type { StrengthPoint } from '../../domain/strength';
import type { Unit } from '../../domain/training';

/** More workouts than this and the points run into each other. Older ones are in History. */
export const SHOWN = 12;

export const tenth = (value: number) => Math.round(value * 10) / 10;

/** "Estimated max: 75 kg". Without weight, it is simply the most reps. */
export function maxText({ value, best }: StrengthPoint, unit: Unit): string {
  if (best.weight === 0) return `Best set: ${plural(best.reps, 'rep')}`;
  return `Estimated max: ${unit === 'kg' ? `${num(Math.round(value))} kg` : num(tenth(value))}`;
}
