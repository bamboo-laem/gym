import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { readBackup } from '../src/application/backup';
import { mergeRecord } from '../src/application/online/merge';
import { Unreachable } from '../src/application/online/ports';
import { writeBackup } from '../src/application/writeBackup';
import { CATALOG } from '../src/domain/catalog';
import { FakeServer, Phone } from './onlinePhone';

let server: FakeServer;
beforeEach(() => { server = new FakeServer(); });
const phone = () => new Phone(server).signIn();
const bench = CATALOG.find(({ id }) => id === 'bench-press')!;

/** One workout with two sets. */
async function train({ service, repository }: Phone, weight = 50) {
  const library = await repository.readAll();
  const gym = await service.addGym('Gym A', library);
  const station = await service.freeStation(bench, library);
  const workout = await service.startWorkout(gym.id, undefined);
  const sets = [await service.logSet(workout.id, station, weight, 10), await service.logSet(workout.id, station, weight, 8)];
  return { gym, station, workout, sets };
}

describe('merging', () => {
  const before = { gymId: 'a', finishedAt: null, sets: { x: { weight: 50, reps: 10 }, y: { weight: 50, reps: 8 } } };

  test('each side keeps what it changed', () => {
    const here = { ...before, sets: { ...before.sets, z: { weight: 50, reps: 6 } } };
    const there = { ...before, finishedAt: 5, sets: { x: { weight: 52, reps: 10 } } };
    expect(mergeRecord(before, here, there)).toEqual({ gymId: 'a', finishedAt: 5, sets: { x: { weight: 52, reps: 10 }, z: { weight: 50, reps: 6 } } });
  });
  test('a change wins over a deletion, on either side', () => {
    expect(mergeRecord(before, null, { ...before, finishedAt: 5 })).toMatchObject({ finishedAt: 5 });
    expect(mergeRecord(before, { ...before, finishedAt: 5 }, null)).toMatchObject({ finishedAt: 5 });
    expect(mergeRecord(before, null, before)).toBeNull();
    expect(mergeRecord(before, before, null)).toBeNull();
  });
  test('a set changed on both sides is never mixed from two', () => {
    const set = (weight: number, reps: number) => ({ ...before, sets: { x: { weight, reps } } });
    expect(mergeRecord(set(50, 10), set(55, 10), set(50, 12))).toEqual(set(50, 12));
  });
  test('without a common past, nothing is dropped', () => {
    expect(mergeRecord(null, { sets: { x: { reps: 1 } } }, { sets: { y: { reps: 2 } } })).toEqual({ sets: { x: { reps: 1 }, y: { reps: 2 } } });
    expect(mergeRecord(null, before, null)).toEqual(before);
  });
});

describe('two phones', () => {
  test('a new phone gets everything, in a form that a backup file can hold', async () => {
    const [a, b] = [await phone(), await phone()];
    await train(a);
    await a.service.setGoal('chest', 12);
    await a.sync();
    await b.sync();
    expect(await b.all()).toEqual(await a.all());
    expect(readBackup(writeBackup(await b.repository.readAll(), new Date())).sets).toHaveLength(2);
  });

  test('both logged before signing in, and both keep all of it', async () => {
    const [a, b] = [await phone(), await phone()];
    await train(a);
    await train(b, 60);
    await a.sync();
    await b.sync();
    await a.sync();
    expect(await a.all()).toEqual(await b.all());
    expect((await a.all()).workouts).toHaveLength(2);
    // A free weight has one history, whatever phone it began on.
    expect((await a.all()).stations).toHaveLength(1);
  });

  test('a deleted workout goes everywhere, after a safety copy, and undoing brings it back', async () => {
    const [a, b] = [await phone(), await phone()];
    const { workout, sets } = await train(a);
    await a.sync();
    await b.sync();
    await a.service.deleteWorkout(workout, sets);
    await a.sync(new Set([workout.id]));
    await b.sync();
    expect((await b.all()).sets).toEqual([]);
    expect(await b.safety.listCopies()).toMatchObject([{ reason: 'delete', sets: 2 }]);
    await a.service.putBackWorkout(workout, sets);
    await a.sync(new Set([workout.id]));
    await b.sync();
    expect((await b.all()).sets).toHaveLength(2);
  });

  test('a set added elsewhere saves its workout from being deleted', async () => {
    const [a, b] = [await phone(), await phone()];
    const { workout, station, sets } = await train(a);
    await a.sync();
    await b.sync();
    await b.service.logSet(workout.id, station, 55, 6);
    await b.sync();
    await a.service.deleteWorkout(workout, sets);
    await a.sync();
    await b.sync();
    for (const one of [a, b]) expect((await one.all()).sets).toHaveLength(3);
  });

  test('a set deleted on one phone goes from the other, and only that one', async () => {
    const [a, b] = [await phone(), await phone()];
    const { sets, workout, station } = await train(a);
    await a.sync();
    await b.sync();
    await a.service.removeSet(sets[0]!);
    const added = await b.service.logSet(workout.id, station, 55, 6);
    await a.sync(new Set([workout.id]));
    await b.sync(new Set([workout.id]));
    await a.sync(new Set());
    for (const one of [a, b]) expect((await one.all()).sets.map(({ id }) => id).sort()).toEqual([sets[1]!.id, added.id].sort());
  });

  test('whatever two phones do in whatever order, they end the same and nothing logged is lost', async () => {
    // A small generator, so that a failure can be repeated.
    let seed = 7;
    const random = (below: number) => { seed = (seed * 48271) % 2147483647; return seed % below; };
    for (let story = 0; story < 12; story++) {
      server = new FakeServer();
      const pair = [await phone(), await phone()];
      const logged = new Set<string>();
      const removed = new Set<string>();
      for (let step = 0; step < 25; step++) {
        const one = pair[random(2)]!;
        const { sets, workouts, stations } = await one.repository.readAll();
        const action = random(6);
        if (action === 0 || workouts.length === 0) (await train(one, 40 + random(20))).sets.forEach(({ id }) => logged.add(id));
        else if (action === 1) logged.add((await one.service.logSet(workouts[random(workouts.length)]!.id, stations[0]!, 50, 9)).id);
        else if (action === 2 && sets.length) await one.service.changeSet(sets[random(sets.length)]!, 45, 1 + random(20));
        else if (action === 3 && sets.length) { const set = sets[random(sets.length)]!; removed.add(set.id); await one.service.removeSet(set); }
        else if (action === 4 && random(3) === 0) {
          const workout = workouts[random(workouts.length)]!;
          const own = sets.filter(({ workoutId }) => workoutId === workout.id);
          own.forEach(({ id }) => removed.add(id));
          await one.service.deleteWorkout(workout, own);
        } else await one.sync();
      }
      for (const one of [...pair, ...pair, ...pair]) await one.sync();
      const [first, second] = await Promise.all(pair.map((one) => one.all()));
      expect(first).toEqual(second);
      const left = new Set(first!.sets.map(({ id }) => id));
      expect([...logged].filter((id) => !left.has(id) && !removed.has(id)), `story ${story}`).toEqual([]);
      expect(() => readBackup(writeBackup(first!, new Date()))).not.toThrow();
    }
  });
});

describe('trouble', () => {
  test('an upload whose answer got lost can be repeated', async () => {
    const [a, b] = [await phone(), await phone()];
    const { workout, station } = await train(a);
    server.beforeAnswer = () => { throw new Unreachable(); };
    await expect(a.sync()).rejects.toThrow(Unreachable);
    server.beforeAnswer = () => {};
    await a.service.logSet(workout.id, station, 55, 5);
    await a.sync();
    await b.sync();
    expect(await b.all()).toEqual(await a.all());
    expect((await b.all()).sets).toHaveLength(3);
  });

  test('a phone that lost its workouts gets them back, and deletes nothing online', async () => {
    const a = await phone();
    const { workout, sets } = await train(a);
    await a.sync();
    await a.repository.update([workout.id], () => ({ remove: { workouts: [workout.id], sets: sets.map(({ id }) => id) } }));
    await a.sync();
    expect((await a.all()).sets).toHaveLength(2);
  });

  test('a set logged while an upload is on its way goes with the next one', async () => {
    const a = await phone();
    const { workout, station } = await train(a);
    server.beforeAnswer = async () => { server.beforeAnswer = () => {}; await a.service.logSet(workout.id, station, 55, 5); };
    await a.sync();
    expect((await a.all()).sets).toHaveLength(3);
    await a.sync(new Set([workout.id]));
    const b = await phone();
    await b.sync();
    expect((await b.all()).sets).toHaveLength(3);
  });

  test('another account, or a server that began anew, gets everything', async () => {
    const a = await phone();
    await train(a);
    await a.sync();
    server.stored.clear();
    server.revision = 0;
    server.account = 'account-2';
    await a.sync();
    expect(server.stored.size).toBe(3);
    expect((await a.all()).sets).toHaveLength(2);
  });

  test('something unreadable online changes nothing here', async () => {
    const a = await phone();
    await train(a);
    await a.sync();
    const before = await a.all();
    server.stored.set('workout/x', { key: 'workout/x', revision: ++server.revision, content: '{"sets":{"s":{"weight":-1}}}' });
    await expect(a.sync()).rejects.toThrow('Update the app');
    expect(await a.all()).toEqual(before);
  });

  test('restoring a file replaces the workouts everywhere, and nothing changed means nothing is sent', async () => {
    const [a, b] = [await phone(), await phone()];
    await train(a);
    const file = await a.repository.readAll();
    await train(a, 60);
    await a.sync();
    await b.sync();
    await a.safety.restore(file);
    await a.sync();
    await b.sync();
    expect((await b.all()).sets).toHaveLength(2);
    const { pushes } = server;
    await a.sync();
    await b.sync();
    expect(server.pushes).toBe(pushes);
  });
});

test('the backup runs by itself, says so, and stops when signed out elsewhere', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const a = new Phone(server);
    const stop = a.online.start();
    await vi.waitFor(() => expect(a.online.getStatus()).toEqual({ is: 'off' }));
    await train(a);
    await expect(a.online.signIn('a@example.com', { challenge: 'c' }, '000000', 'x')).rejects.toThrow('wrong');
    expect(await a.online.signIn(' a@example.com', { challenge: 'c' }, '123456', 'x')).toEqual({ isNew: true });
    const reaches = (state: string) => vi.waitFor(() => expect(a.online.getStatus()).toMatchObject({ is: 'on', email: 'a@example.com', sync: state }), 5000);
    await reaches('done');
    expect(server.stored.size).toBe(3);

    await a.service.setGoal('chest', 9);
    await reaches('waiting');
    await vi.advanceTimersByTimeAsync(4000);
    await reaches('done');
    expect(server.stored.get('goal/chest')?.content).toBe('{"sets":9}');

    server.tokens.clear();
    await a.service.setGoal('chest', 10);
    await vi.advanceTimersByTimeAsync(4000);
    await reaches('signed-out');
    await a.online.signIn('a@example.com', { challenge: 'c' }, '123456', 'x');
    await reaches('done');
    expect(server.stored.get('goal/chest')?.content).toBe('{"sets":10}');
    await a.online.signOut();
    expect(a.online.getStatus()).toEqual({ is: 'off' });
    stop();
  } finally {
    vi.useRealTimers();
  }
});
