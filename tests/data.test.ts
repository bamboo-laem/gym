import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { readBackup } from '../src/application/backup';
import type { GymRepository, Snapshot, Watch } from '../src/application/ports';
import { SafetyService } from '../src/application/safetyService';
import { TrainingService } from '../src/application/trainingService';
import { writeBackup } from '../src/application/writeBackup';
import { DexieGymRepository } from '../src/data/dexieGymRepository';
import { DexieSafetyCopies } from '../src/data/dexieSafetyCopies';
import { CATALOG } from '../src/domain/catalog';

let count = 0;
let clock: number;
let repository: GymRepository;
let safety: SafetyService;
let service: TrainingService;

const first = <T>(watch: Watch<T>) => new Promise<T>((resolve, reject) => {
  const stop = watch((data) => { resolve(data); setTimeout(() => stop()); }, reject);
});
const library = () => first(repository.watchLibrary);
const bench = CATALOG.find(({ id }) => id === 'bench-press')!;
const pulldown = CATALOG.find(({ id }) => id === 'lat-pulldown')!;

beforeEach(() => {
  count += 1;
  clock = Date.parse('2026-12-30T08:00:00Z');
  repository = new DexieGymRepository(`test-${count}`);
  safety = new SafetyService(repository, new DexieSafetyCopies(`copies-${count}`), () => new Date(clock));
  let id = 0;
  service = new TrainingService(repository, safety, () => `id-${++id}`, () => clock);
});

async function train() {
  const gym = await service.addGym(' Gym  A ', await library());
  const workout = await service.startWorkout(gym.id, undefined);
  const free = await service.freeStation(bench, await library());
  const machine = await service.addMachine(pulldown, gym.id, 'number', '');
  const sets = [await service.logSet(workout.id, free, 50, 10), await service.logSet(workout.id, machine, 9, 12), await service.logSet(workout.id, free, 52.5, 8)];
  return { gym, workout, free, machine, sets };
}

test('a workout is saved as it was typed', async () => {
  const { gym, sets, free } = await train();
  expect(gym.name).toBe('Gym A');
  const all = await repository.readAll();
  expect(all.sets).toHaveLength(3);
  expect(all.sets.find(({ id }) => id === sets[1]!.id)).toMatchObject({ weight: 9, unit: 'number', reps: 12 });
  expect((await first(repository.watchStation(free.id))).map(({ weight }) => weight)).toEqual([50, 52.5]);
});

test('sets logged in the same moment keep their order', async () => {
  const { sets } = await train();
  expect(new Set(sets.map(({ at }) => at)).size).toBe(3);
});

test('names and free weights are not made twice', async () => {
  const { gym, free } = await train();
  expect((await service.addGym('gym a', await library())).id).toBe(gym.id);
  expect((await service.freeStation(bench, await library())).id).toBe(free.id);
  expect((await service.addExercise('bench PRESS', 'legs', 'machine', await library())).id).toBe('bench-press');
});

test('the latest sets of each station come newest first', async () => {
  const { gym, free, machine } = await train();
  clock += 86_400_000;
  const next = await service.startWorkout(gym.id, undefined);
  await service.logSet(next.id, free, 55, 8);
  const latest = await first(repository.watchLatest);
  expect(latest.map((sets) => [sets[0]!.stationId, sets.map(({ weight }) => weight)])).toEqual([[free.id, [55]], [machine.id, [9]]]);
});

test('starting again finishes the open workout, or removes it if it is empty', async () => {
  const { gym, workout } = await train();
  const second = await service.startWorkout(gym.id, { workout, sets: 3 });
  await service.startWorkout(gym.id, { workout: second, sets: 0 });
  const { workouts } = await repository.readAll();
  expect(workouts.map(({ id }) => id)).not.toContain(second.id);
  expect(workouts.find(({ id }) => id === workout.id)!.finishedAt).toBe(clock);
});

test('impossible sets are refused', async () => {
  const { workout, free } = await train();
  await expect(service.logSet(workout.id, free, -1, 5)).rejects.toThrow('Weight');
  await expect(service.logSet(workout.id, free, NaN, 5)).rejects.toThrow('Weight');
  await expect(service.logSet(workout.id, free, 50, 0)).rejects.toThrow('Reps');
  await expect(service.logSet(workout.id, free, 50, 2.5)).rejects.toThrow('Reps');
});

test('a deleted workout can be put back, and leaves a safety copy', async () => {
  const { workout, sets } = await train();
  const before = await repository.readAll();
  await service.deleteWorkout(workout, sets);
  expect((await repository.readAll()).sets).toEqual([]);
  expect((await safety.listCopies())[0]).toMatchObject({ reason: 'delete', sets: 3 });
  await service.putBackWorkout(workout, sets);
  expect(await repository.readAll()).toEqual(before);
});

test('a backup file brings everything back', async () => {
  await train();
  await service.setGoal('chest', 12);
  await service.addExercise('Hanging', 'core', 'body', await library());
  const before = await repository.readAll();
  const text = writeBackup(before, new Date(clock));
  await repository.replaceAll({ gyms: [], exercises: [], stations: [], goals: [], workouts: [], sets: [] });
  await safety.restore(readBackup(text));
  expect(await repository.readAll()).toEqual(before);
});

test('restoring a copy can itself be undone', async () => {
  const { workout, sets } = await train();
  await safety.copyNow('daily');
  const [daily] = await safety.listCopies();
  await service.removeSet(sets[0]!);
  await safety.restoreCopy(daily!.id);
  expect((await repository.readAll()).sets).toHaveLength(3);
  expect((await safety.listCopies())[0]).toMatchObject({ reason: 'restore', sets: 2 });
  expect(workout.finishedAt).toBeNull();
});

test('there is one daily copy a day', async () => {
  await train();
  await Promise.all([safety.copyOnceADay(), safety.copyOnceADay()]);
  await safety.copyOnceADay();
  expect(await safety.listCopies()).toHaveLength(1);
});

test('damaged and foreign files change nothing', async () => {
  await train();
  const good = await repository.readAll();
  const written = (change: Partial<Snapshot>) => writeBackup({ ...good, ...change }, new Date(clock));
  expect(() => readBackup('nonsense')).toThrow('not a backup');
  expect(() => readBackup('{"app":"habit-tracker","version":5}')).toThrow('not a backup');
  expect(() => readBackup('{"app":"gym-tracker","version":99}')).toThrow('newer version');
  expect(() => readBackup(written({ workouts: [] }))).toThrow('belong to nothing');
  expect(() => readBackup(written({ stations: [...good.stations, good.stations[0]!] }))).toThrow('damaged');
  expect(() => readBackup(written({ sets: [{ ...good.sets[0]!, reps: 0 }] }))).toThrow('sets.0.reps');
});
