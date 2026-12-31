import type { Page } from '@playwright/test';
import type { Snapshot } from '../src/application/ports';
import { writeBackup } from '../src/application/writeBackup';
import { localDateOf } from '../src/domain/localDate';
import type { Exercise, Station, Workout, WorkSet } from '../src/domain/training';

type Done = [station: string, ...sets: [weight: number, reps: number][]];
type Day = [daysAgo: number, hour: number, gym: string, ...done: Done[]];

const DAY = 86_400_000;
const free = (id: string, exerciseId: string): Station => ({ id, exerciseId, gymId: null, name: '', unit: 'kg' });

export function snapshotOf(days: Day[], over: Partial<Snapshot> = {}): Snapshot {
  const workouts: Workout[] = [];
  const sets: WorkSet[] = [];
  for (const [daysAgo, hour, gymId, ...done] of days) {
    const day = new Date(Date.now() - daysAgo * DAY);
    const startedAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour).getTime();
    const id = `w-${daysAgo}-${hour}`;
    let at = startedAt;
    for (const [stationId, ...own] of done) for (const [weight, reps] of own) {
      const unit = over.stations?.find((one) => one.id === stationId)?.unit ?? stations.find((one) => one.id === stationId)!.unit;
      sets.push({ id: `${id}-${sets.length}`, workoutId: id, stationId, weight, unit, reps, at: (at += 120_000) });
    }
    workouts.push({ id, gymId, date: localDateOf(new Date(startedAt)), startedAt, finishedAt: at });
  }
  return { gyms: [{ id: 'a', name: 'Gym A' }, { id: 'b', name: 'Gym B' }], exercises: [], stations, goals: [], workouts, sets, ...over };
}

const stations: Station[] = [
  free('bench', 'bench-press'), free('press', 'shoulder-press-dumbbell'), free('raise', 'lateral-raise'), free('hammer', 'hammer-curl'),
  { id: 'pull-a', exerciseId: 'lat-pulldown', gymId: 'a', name: '', unit: 'number' },
  { id: 'pull-kg', exerciseId: 'lat-pulldown', gymId: 'a', name: '', unit: 'kg' },
  { id: 'chest-a', exerciseId: 'chest-press-machine', gymId: 'a', name: '', unit: 'kg' },
  free('hang', 'hanging-leg-raise'),
];

/** Half a year, made up: two gyms, two machines for one exercise, and two workouts on one day. */
export const usual = snapshotOf([
  [170, 18, 'a', ['bench', [55, 9], [50, 8], [50, 8], [45, 6]], ['pull-a', [7, 12], [8, 9]]],
  [125, 18, 'a', ['bench', [45, 10], [55, 10], [55, 5], [25, 10]]],
  [90, 18, 'a', ['bench', [25, 10], [45, 10], [65, 2], [65, 1], [55, 6], [55, 4]]],
  [36, 9, 'a', ['hammer', [10, 12], [12, 11], [12, 9]]],
  [36, 20, 'a', ['chest-a', [35, 12], [40, 11], [45, 9], [45, 7]], ['hammer', [10, 11]]],
  [27, 18, 'a', ['bench', [25, 10], [45, 10], [65, 4], [55, 11], [55, 9]], ['pull-kg', [30, 12], [35, 11], [40, 9]]],
  [16, 18, 'b', ['press', [16, 9], [16, 8]], ['raise', [7, 12], [7, 11]]],
  [10, 18, 'a', ['chest-a', [50, 9], [50, 7], [45, 8]], ['hang', [0, 8], [0, 10]]],
  [6, 18, 'a', ['press', [14, 12], [14, 11], [16, 10], [16, 8]], ['raise', [8, 12], [8, 10]]],
  [1, 18, 'a', ['bench', [25, 10], [45, 10], [55, 11], [55, 11]]],
]);

/** Years of training, with every name long. */
export function years(workoutCount: number): Snapshot {
  const exercises: Exercise[] = Array.from({ length: 60 }, (_, i) => ({
    id: `own-${i}`, name: `Single arm half kneeling landmine press number ${i}`, muscle: 'shoulders', equipment: 'dumbbell',
  }));
  const own = exercises.map(({ id }) => free(`s-${id}`, id));
  return snapshotOf(
    Array.from({ length: workoutCount }, (_, i): Day => [
      (workoutCount - i) * 2, 18, 'a',
      ...Array.from({ length: 6 }, (__, j): Done => [own[(i + j * 7) % own.length]!.id, ...Array.from({ length: 4 }, (): [number, number] => [20 + (i % 40) * 1.25, 8 + (i % 5)])]),
    ]),
    { exercises, stations: own, gyms: [{ id: 'a', name: 'The very large leisure and fitness centre on Station Road' }] },
  );
}

/** Restores a backup the way the user does. */
export async function fill(page: Page, snapshot: Snapshot) {
  await page.goto('/');
  await page.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(writeBackup(snapshot, new Date())) });
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await page.getByText('Good to see you').waitFor();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
}
