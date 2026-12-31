import { daysBetween, formatDate, localDateOf, type LocalDate } from '../domain/localDate';
import type { Measure } from '../domain/session';
import type { Equipment, Muscle, Unit, WorkSet } from '../domain/training';

const numbers = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
export const num = (value: number) => numbers.format(value);
export const plural = (count: number, one: string, many = `${one}s`) => `${num(count)} ${count === 1 ? one : many}`;

export const MUSCLE_NAMES: Record<Muscle, string> = { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', arms: 'Arms', legs: 'Legs', core: 'Core' };
export const EQUIPMENT_NAMES: Record<Equipment, string> = { barbell: 'Barbell', dumbbell: 'Dumbbell', machine: 'Machine', cable: 'Cable', body: 'Body weight' };

/** "50 kg", or "Number 9" for a machine that shows plain numbers. */
export const weightText = (weight: number, unit: Unit) => (unit === 'kg' ? `${num(weight)} kg` : `Number ${num(weight)}`);

/** "50 kg for 10 reps" */
export const setText = ({ weight, unit, reps }: Pick<WorkSet, 'weight' | 'unit' | 'reps'>) =>
  (weight === 0 ? plural(reps, 'rep') : `${weightText(weight, unit)} for ${plural(reps, 'rep')}`);

export const totalText = (total: number, measure: Measure) => (measure === 'kg' ? `${num(total)} kg` : plural(total, 'rep'));

export const dayOf = (at: number) => localDateOf(new Date(at));

export const shortDate = (date: LocalDate) => formatDate(date, { day: 'numeric', month: 'short' });

export function ago(date: LocalDate, today: LocalDate): string {
  const days = daysBetween(date, today);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 84) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 730) return `${Math.floor(days / 30.44)} months ago`;
  return `${Math.floor(days / 365.25)} years ago`;
}

/** "Today", "5 Dec", or with the year when it was long ago. */
export function dayText(at: number, today: LocalDate): string {
  const date = dayOf(at);
  if (date === today) return 'Today';
  const isRecent = daysBetween(date, today) < 300;
  return isRecent ? shortDate(date) : formatDate(date, { day: 'numeric', month: 'short', year: '2-digit' });
}

/** "▲ 5", "▼ 5" or "Same". */
export const changeText = (by: number) => (by === 0 ? 'Same' : `${by > 0 ? '▲' : '▼'} ${num(Math.abs(by))}`);
