import type { LocalDate } from './localDate';

export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'] as const;
export type Muscle = (typeof MUSCLES)[number];

export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'body'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/** What is printed on the weights. A machine with plain numbers says nothing about kilograms, so the two never mix. */
export const UNITS = ['kg', 'number'] as const;
export type Unit = (typeof UNITS)[number];

export interface Gym {
  id: string;
  name: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  equipment: Equipment;
}

/**
 * What an exercise is done on. History belongs to this and not to the exercise, because 40 on one machine
 * is not 40 on another. Free weights weigh the same everywhere, so theirs has no gym.
 */
export interface Station {
  id: string;
  exerciseId: string;
  gymId: string | null;
  /** Tells two machines for the same exercise in one gym apart. Empty when there is nothing to tell apart. */
  name: string;
  unit: Unit;
}

export interface Workout {
  id: string;
  gymId: string;
  /** The day it started, so that a workout past midnight stays in one piece. */
  date: LocalDate;
  /** Milliseconds, as from Date.now(). */
  startedAt: number;
  finishedAt: number | null;
}

/** One set, as it was typed. */
export interface WorkSet {
  id: string;
  workoutId: string;
  stationId: string;
  weight: number;
  /** Kept with the set, so that nothing changed later can alter what was lifted. */
  unit: Unit;
  reps: number;
  /** Milliseconds. Also the order of sets. */
  at: number;
}

/** The sets that a week should have for one muscle. */
export interface Goal {
  muscle: Muscle;
  sets: number;
}

/** The reps to train between: add reps up to the top, then add weight. */
export const REPS = { from: 8, to: 12 } as const;

export const MAX_WEIGHT = 1000;
export const MAX_REPS = 500;

export const isFreeWeight = (equipment: Equipment) => equipment === 'barbell' || equipment === 'dumbbell' || equipment === 'body';
