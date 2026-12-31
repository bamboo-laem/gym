import type { Exercise, Gym, Station } from '../domain/training';
import { EQUIPMENT_NAMES } from './text';

/** Where a station is, and which one: "Barbell", or "Gym A, in kg". */
export function placeOf(station: Station, exercise: Exercise, gyms: ReadonlyMap<string, Gym>): string {
  if (station.gymId === null) return EQUIPMENT_NAMES[exercise.equipment];
  return `${gyms.get(station.gymId)?.name ?? 'Unknown gym'}, ${station.name || (station.unit === 'kg' ? 'in kg' : 'numbers')}`;
}
