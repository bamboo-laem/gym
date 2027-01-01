import { describe, expect, test } from 'vitest';
import { allExercises, CATALOG, searchExercises } from '../src/domain/catalog';
import { ladderOf, repsAt, workingWeight } from '../src/domain/ladder';
import { localDate } from '../src/domain/localDate';
import { aimFor, suggestSet } from '../src/domain/nextSet';
import { measureOf, sessionsOf, totalOf } from '../src/domain/session';
import { firstShown, leadOf, stairsOf } from '../src/domain/stairs';
import { notchesOf, stopsOf } from '../src/domain/stops';
import { directionOf, strengthPoints, trendOf } from '../src/domain/strength';
import { goalFor, weeksOf } from '../src/domain/week';
import { activeWorkout, byStation, IDLE_MS } from '../src/domain/workout';
import { workoutName } from '../src/domain/workoutName';
import { bench, benchSets, setOf } from './bench';

const last = bench.at(-2)!;

describe('totals', () => {
  test('match the bench press log', () => {
    expect(bench.map(({ sets }) => totalOf(sets, 'kg'))).toEqual([1565, 1525, 1445, 2060, 1910]);
  });
  test('two workouts on one day stay apart', () => {
    const sets = [setOf(12, 10, { workoutId: 'morning', at: 1 }), setOf(20, 10, { workoutId: 'night', at: 2 })];
    expect(sessionsOf(sets).map(({ workoutId }) => workoutId)).toEqual(['morning', 'night']);
  });
  test('numbers on a machine never become kilograms', () => {
    const sets = [setOf(9, 12, { unit: 'number' }), setOf(10, 8, { unit: 'number' })];
    expect(measureOf(sets)).toBe('reps');
    expect(totalOf(sets, 'reps')).toBe(20);
    expect(totalOf(sets, 'kg')).toBe(0);
  });
  test('without a weight, reps are counted', () => expect(measureOf([setOf(0, 10)])).toBe('reps'));
  test('small steps do not drift', () => expect(totalOf([setOf(0.1, 3), setOf(0.2, 3)], 'kg')).toBe(0.9));
});

describe('the next set', () => {
  test('starts from the same place in the last workout', () => {
    expect(suggestSet([], last)).toEqual({ weight: 25, reps: 10 });
    expect(suggestSet([setOf(25, 10), setOf(45, 10)], last)).toEqual({ weight: 65, reps: 4 });
  });
  test('repeats the set just done once last time has run out', () => {
    expect(suggestSet([1, 2, 3, 4, 5].map(() => setOf(60, 9)), last)).toEqual({ weight: 60, reps: 9 });
  });
  test('has nothing to offer the first time', () => expect(suggestSet([], undefined)).toBeUndefined());

  test('compares with the same turn at the same weight', () => {
    expect(aimFor(55, [], last)).toEqual({ kind: 'moreReps', last: 11, aim: 12 });
    expect(aimFor(55, [setOf(55, 11)], last)).toEqual({ kind: 'moreReps', last: 9, aim: 10 });
    expect(aimFor(55, [setOf(55, 11), setOf(55, 10)], last)).toEqual({ kind: 'moreReps', last: 9, aim: 10 });
  });
  test('asks for more weight at 12 reps', () => {
    const [session] = sessionsOf([setOf(50, 12)]);
    expect(aimFor(50, [], session)).toEqual({ kind: 'moreWeight', last: 12 });
  });
  test('says when a weight or an exercise is new', () => {
    expect(aimFor(60, [], last)).toEqual({ kind: 'newWeight' });
    expect(aimFor(55, [], undefined)).toEqual({ kind: 'first' });
  });
});

describe('the stairs of a workout', () => {
  test('climb from set to set', () => {
    expect(stairsOf(last.sets.slice(0, 3), 'kg').map(({ from, size }) => [from, size])).toEqual([[0, 250], [250, 450], [700, 260]]);
  });
  test('compare after the same number of sets', () => {
    expect(leadOf([setOf(25, 10), setOf(45, 12)], last, 'kg')).toBe(90);
    expect(leadOf([setOf(25, 8)], last, 'reps')).toBe(-2);
    expect(leadOf([], last, 'kg')).toBe(0);
    expect(leadOf([...last.sets, setOf(20, 10)], last, 'kg')).toBe(200);
  });
  test('keep the next set in view', () => {
    expect(firstShown(4, 3, 4)).toBe(0);
    expect(firstShown(12, 0, 8)).toBe(0);
    expect(firstShown(12, 7, 8)).toBe(1);
    expect(firstShown(12, 12, 8)).toBe(4);
  });
});

describe('the weights of a machine', () => {
  const others = [[32, 36, 41, 46], [36, 41, 50, 64], [41, 46, 50, 59], [7, 64]];
  test('are its own, and those that other machines share', () => {
    // 41 is too near its own 40. 32, 59 and 7 are known from one machine only.
    expect(stopsOf([27, 40, 55, 40], others)).toEqual([27, 36, 40, 46, 50, 55, 64]);
  });
  test('are not guessed from one or two', () => expect(stopsOf([36, 55], others)).toEqual([]));
  test('are the notches of the wheel', () => {
    const notches = notchesOf([36, 41, 46, 50, 55], 46, 1);
    expect(notches.slice(notches.indexOf(36), notches.indexOf(55) + 1)).toEqual([36, 41, 46, 50, 55]);
  });
  test('leave no weight out where one could be missing', () => {
    const notches = notchesOf([20, 27, 32], 32, 1);
    expect(notches.slice(0, 31)).toEqual([...Array.from({ length: 28 }, (_, i) => i), 32, 33, 34]);
    expect(new Set(notches).size).toBe(notches.length);
    expect(notchesOf([20, 25, 30], 27.3, 1)).toContain(27.3);
  });
});

describe('strength', () => {
  const points = strengthPoints(bench);
  test('is estimated from the best set of each workout', () => {
    expect(points.map(({ value }) => Math.round(value * 10) / 10)).toEqual([71.5, 73.3, 69.3, 75.2, 75.2]);
    expect(points.map(({ best }) => [best.weight, best.reps])).toEqual([[55, 9], [55, 10], [65, 2], [55, 11], [55, 11]]);
  });
  test('has a trend with its uncertainty', () => {
    const trend = trendOf(points)!;
    expect(trend.perMonth).toBeCloseTo(0.69, 1);
    expect(trend.error).toBeCloseTo(0.52, 1);
    expect(directionOf(trend)).toBe('probablyRising');
  });
  test('has no trend from two workouts', () => expect(trendOf(points.slice(0, 2))).toBeNull());
  test('counts reps when nothing is loaded', () => {
    expect(strengthPoints(sessionsOf([setOf(0, 8), setOf(0, 11, { at: 1 })]))[0]!.value).toBe(11);
  });
  test('a flat line has no direction', () => expect(directionOf({ perMonth: 0, error: 0 })).toBe('unclear'));
});

describe('the staircase', () => {
  test('has the most reps at every weight', () => {
    expect(ladderOf(bench)).toEqual([[25, 10], [45, 10], [50, 8], [55, 11], [65, 4]].map(([weight, best]) => ({ weight, best })));
  });
  test('shows how one weight went', () => {
    expect(repsAt(55, bench).map(({ best }) => best)).toEqual([9, 10, 6, 11, 11]);
    expect(repsAt(55, bench).at(-1)!.reps).toEqual([11, 11]);
    expect(repsAt(50, bench)).toHaveLength(1);
  });
  test('opens on the weight being worked on, not on a single try', () => {
    expect(workingWeight(bench)).toBe(55);
    expect(workingWeight(bench.slice(0, 4))).toBe(55);
    expect(workingWeight([])).toBeUndefined();
  });
});

describe('a workout', () => {
  const workout = { id: 'a', gymId: 'g', date: localDate('2026-12-30'), startedAt: 1000, finishedAt: null };
  test('goes on until it is finished or left alone', () => {
    expect(activeWorkout([workout], new Map(), 2000)).toBe(workout);
    expect(activeWorkout([workout], new Map(), 1000 + IDLE_MS)).toBeUndefined();
    expect(activeWorkout([workout], new Map([['a', 5000]]), 1000 + IDLE_MS)).toBe(workout);
    expect(activeWorkout([{ ...workout, finishedAt: 1500 }], new Map(), 2000)).toBeUndefined();
  });
  test('lists exercises in the order they were started', () => {
    const sets = [setOf(1, 1, { stationId: 'b', at: 1 }), setOf(1, 1, { stationId: 'a', at: 2 }), setOf(1, 1, { stationId: 'b', at: 3 })];
    expect(byStation(sets).map(({ stationId, sets: own }) => [stationId, own.length])).toEqual([['b', 2], ['a', 1]]);
  });
});

describe('a week', () => {
  const today = localDate('2026-12-30');
  const day = (date: string, muscle: 'chest' | 'legs' = 'chest') => ({ date: localDate(date), muscle, kg: 100 });
  const weeks = weeksOf([day('2026-12-28'), day('2026-12-27'), day('2026-12-21', 'legs'), day('2026-12-01'), day('2020-01-01')], today, 5, 1);
  test('starts on Monday and keeps empty weeks', () => {
    expect(weeks.map(({ start, sets }) => [start, sets.chest, sets.legs])).toEqual([
      ['2026-11-30', 1, 0], ['2026-12-07', 0, 0], ['2026-12-14', 0, 0], ['2026-12-21', 1, 1], ['2026-12-28', 1, 0],
    ]);
  });
  test('gets its goal from the weeks that were trained', () => {
    expect(goalFor('chest', [], weeks)).toBe(1);
    expect(goalFor('chest', [{ muscle: 'chest', sets: 12 }], weeks)).toBe(12);
    expect(goalFor('chest', [], weeks.slice(-1))).toBe(8);
  });
});

describe('exercises', () => {
  test('have ids and names of their own', () => {
    expect(new Set(CATALOG.map(({ id }) => id)).size).toBe(CATALOG.length);
    expect(new Set(CATALOG.map(({ name }) => name.toLowerCase())).size).toBe(CATALOG.length);
  });
  // Phones hold these ids. This list may grow, but nothing may leave it.
  test('never lose an id', () => expect(CATALOG.map(({ id }) => id).sort()).toMatchSnapshot());
  test('are found by the start of any word', () => {
    const names = (typed: string) => searchExercises(allExercises([]), typed).map(({ name }) => name);
    expect(names('row')).toEqual(['Barbell row', 'Cable row', 'Dumbbell row', 'Row machine']);
    expect(names('pull lat')).toEqual(['Lat pulldown']);
    expect(names('LAT-pul')).toEqual(['Lat pulldown']);
  });
});

test('the log has 23 sets', () => expect(benchSets).toHaveLength(23));

test('a workout is named after what it trained', () => {
  expect(workoutName(['arms', 'chest', 'arms'])).toBe('Arms and chest');
  expect(workoutName(['shoulders'])).toBe('Shoulders');
  expect(workoutName(['arms', 'chest', 'shoulders'])).toBe('Upper body');
  expect(workoutName(['arms', 'legs', 'shoulders'])).toBe('Full body');
  expect(workoutName([])).toBe('Nothing logged');
});
