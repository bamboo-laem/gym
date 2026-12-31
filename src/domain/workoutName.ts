import type { Muscle } from './training';

/** A name for a workout from what it trained, given once per set. The muscle with the most sets comes first. */
export function workoutName(muscles: readonly Muscle[]): string {
  const count = new Map<Muscle, number>();
  for (const muscle of muscles) count.set(muscle, (count.get(muscle) ?? 0) + 1);
  const found = [...count].sort((a, b) => b[1] - a[1]).map(([muscle]) => muscle);
  if (found.length > 2) return found.includes('legs') ? 'Full body' : 'Upper body';
  const text = found.join(' and ');
  return text ? text[0]!.toUpperCase() + text.slice(1) : 'Nothing logged';
}
