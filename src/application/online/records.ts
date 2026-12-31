import { groupBy } from '../../domain/groupBy';
import { checkRows } from '../backup';
import type { WorkSet } from '../../domain/training';
import type { Snapshot } from '../ports';
import type { Content } from './merge';

/** A workout travels with its sets, so that the two can never come apart. */
export const workoutKey = (id: string) => `workout/${id}`;
/** Null for a key that is not a workout's. */
export const workoutIdOf = (key: string) => (key.startsWith('workout/') ? key.slice('workout/'.length) : null);

const contentOf = ({ stationId, weight, unit, reps, at }: WorkSet) => ({ stationId, weight, unit, reps, at });

/** The library comes first, because workouts refer to it. */
export function recordsOf({ gyms, exercises, stations, goals, workouts, sets }: Snapshot): Map<string, Content> {
  const setsOf = groupBy(sets, ({ workoutId }) => workoutId);
  return new Map<string, Content>([
    ...gyms.map(({ id, ...rest }) => [`gym/${id}`, rest] as const),
    ...exercises.map(({ id, ...rest }) => [`exercise/${id}`, rest] as const),
    ...stations.map(({ id, ...rest }) => [`station/${id}`, rest] as const),
    ...goals.map(({ muscle, ...rest }) => [`goal/${muscle}`, rest] as const),
    ...workouts.map(({ id, ...rest }) => [workoutKey(id), {
      ...rest,
      sets: Object.fromEntries((setsOf.get(id) ?? []).map((set) => [set.id, contentOf(set)])),
    }] as const),
  ]);
}

/** Checked, because a row with a missing field could stop the app from opening. */
export function rowsOf(records: Iterable<readonly [key: string, content: Content]>): Snapshot {
  const rows: Record<keyof Snapshot, unknown[]> = { gyms: [], exercises: [], stations: [], goals: [], workouts: [], sets: [] };
  for (const [key, content] of records) {
    const [kind, id] = key.split('/');
    if (kind === 'gym') rows.gyms.push({ ...content, id });
    else if (kind === 'exercise') rows.exercises.push({ ...content, id });
    else if (kind === 'station') rows.stations.push({ ...content, id });
    else if (kind === 'goal') rows.goals.push({ ...content, muscle: id });
    else if (kind === 'workout') {
      const { sets, ...workout } = content;
      rows.workouts.push({ ...workout, id });
      rows.sets.push(...Object.entries(sets as Record<string, object>).map(([setId, set]) => ({ ...set, id: setId, workoutId: id })));
    } else throw new Error('The online backup holds something this version of the app does not know. Update the app.');
  }
  return checkRows(rows);
}
