import { round } from './session';
import { MAX_REPS, MAX_WEIGHT } from './training';

/** The steps offered for one notch of the weight wheel. */
export const STEPS = [0.25, 0.5, 1, 1.25, 2, 2.5, 5] as const;
export const SMALLEST_STEP = 0.05;
export const LARGEST_STEP = 50;

/** How many notches a wheel holds on each side. More are added when an end comes near. */
const REACH = 60;

/** Weights around one, on the grid of the step. The weight itself stays on the wheel even when it falls between two notches. */
export function weightsAround(weight: number, step: number): number[] {
  const middle = Math.floor(weight / step);
  const values = new Set([weight]);
  for (let i = Math.max(0, middle - REACH); i <= middle + REACH; i++) {
    const value = round(i * step);
    if (value <= MAX_WEIGHT) values.add(value);
  }
  return [...values].sort((a, b) => a - b);
}

export function repsAround(reps: number): number[] {
  const from = Math.max(1, reps - REACH);
  return Array.from({ length: Math.min(MAX_REPS, reps + REACH) - from + 1 }, (_, i) => from + i);
}
