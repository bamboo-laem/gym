import { z } from 'zod';
import { CATALOG } from '../domain/catalog';
import { isLocalDate } from '../domain/localDate';
import { EQUIPMENT, MAX_REPS, MAX_WEIGHT, MUSCLES, UNITS, type Exercise, type Goal, type Gym, type Station, type Workout, type WorkSet } from '../domain/training';
import type { Snapshot } from './ports';
import { BACKUP_APP, BACKUP_VERSION } from './writeBackup';

/** The ids that the app makes. Others could not travel to the online backup. */
const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const name = z.string().min(1);
const moment = z.number().int().nonnegative();
const unit = z.enum(UNITS);

const gym = z.object({ id, name }) satisfies z.ZodType<Gym>;
const exercise = z.object({ id, name, muscle: z.enum(MUSCLES), equipment: z.enum(EQUIPMENT) }) satisfies z.ZodType<Exercise>;
const station = z.object({ id, exerciseId: id, gymId: id.nullable(), name: z.string(), unit }) satisfies z.ZodType<Station>;
const workout = z.object({
  id, gymId: id, date: z.string().refine(isLocalDate), startedAt: moment, finishedAt: moment.nullable(),
}) satisfies z.ZodType<Workout>;
const set = z.object({
  id, workoutId: id, stationId: id, unit, at: moment,
  weight: z.number().min(0).max(MAX_WEIGHT), reps: z.number().int().min(1).max(MAX_REPS),
}) satisfies z.ZodType<WorkSet>;
const goal = z.object({ muscle: z.enum(MUSCLES), sets: z.number().int().min(0) }) satisfies z.ZodType<Goal>;

const rows = z.object({
  gyms: z.array(gym),
  exercises: z.array(exercise),
  stations: z.array(station),
  goals: z.array(goal),
  workouts: z.array(workout),
  sets: z.array(set),
}) satisfies z.ZodType<Snapshot>;
const backup = rows.extend({ app: z.literal(BACKUP_APP), version: z.literal(BACKUP_VERSION), exportedAt: z.string() });

/** For rows that come from the online backup. */
export function checkRows(found: unknown): Snapshot {
  const result = rows.safeParse(found);
  if (!result.success) throw new Error('Something in the online backup cannot be read. Update the app, then try again.');
  return result.data;
}

const NOT_OURS = 'That file is not a backup from this app.';

/** Throws an error with a message fit to show the user. Nothing is saved here. */
export function readBackup(text: string): Snapshot {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(NOT_OURS);
  }
  const head = z.object({ app: z.literal(BACKUP_APP), version: z.number() }).safeParse(json);
  if (!head.success) throw new Error(NOT_OURS);
  if (head.data.version > BACKUP_VERSION) throw new Error('That backup was made by a newer version of the app. Update the app, then try again.');
  const result = backup.safeParse(json);
  if (!result.success) throw new Error(`That backup is damaged (problem at “${result.error.issues[0]?.path.join('.') ?? 'the start'}”).`);
  const { gyms, exercises, stations, goals, workouts, sets } = result.data;
  const snapshot = { gyms, exercises, stations, goals, workouts, sets };
  if (!fitsTogether(snapshot)) throw new Error('That backup is damaged: some of its parts belong to nothing.');
  return snapshot;
}

function fitsTogether({ gyms, exercises, stations, goals, workouts, sets }: Snapshot): boolean {
  const lists = [gyms, exercises, stations, workouts, sets].map((rows) => rows.map((row) => row.id));
  if (lists.some((ids) => new Set(ids).size !== ids.length) || new Set(goals.map((row) => row.muscle)).size !== goals.length) return false;
  const [gymIds, exerciseIds, stationIds, workoutIds] = lists.map((ids) => new Set(ids)) as [Set<string>, Set<string>, Set<string>, Set<string>];
  for (const row of CATALOG) exerciseIds.add(row.id);
  return stations.every((row) => exerciseIds.has(row.exerciseId) && (row.gymId === null || gymIds.has(row.gymId)))
    && workouts.every((row) => gymIds.has(row.gymId))
    && sets.every((row) => workoutIds.has(row.workoutId) && stationIds.has(row.stationId));
}
