import type { Equipment, Exercise, Muscle } from './training';

const all = (muscle: Muscle, rows: [id: string, name: string, equipment: Equipment][]): Exercise[] =>
  rows.map(([id, name, equipment]) => ({ id, name, muscle, equipment }));

/**
 * The exercises everyone starts with. Logged sets point at these ids, so never rename or remove one.
 * A name may change.
 */
export const CATALOG: readonly Exercise[] = [
  ...all('chest', [
    ['bench-press', 'Bench press', 'barbell'],
    ['incline-bench-press', 'Incline bench press', 'barbell'],
    ['dumbbell-bench-press', 'Dumbbell bench press', 'dumbbell'],
    ['chest-press-machine', 'Chest press', 'machine'],
    ['pec-fly', 'Pec fly', 'machine'],
    ['cable-fly', 'Cable fly', 'cable'],
    ['push-up', 'Push-up', 'body'],
    ['dip-machine', 'Dip machine', 'machine'],
  ]),
  ...all('back', [
    ['lat-pulldown', 'Lat pulldown', 'machine'],
    ['cable-row', 'Cable row', 'cable'],
    ['row-machine', 'Row machine', 'machine'],
    ['barbell-row', 'Barbell row', 'barbell'],
    ['dumbbell-row', 'Dumbbell row', 'dumbbell'],
    ['pull-up', 'Pull-up', 'body'],
    ['deadlift', 'Deadlift', 'barbell'],
    ['back-extension', 'Back extension', 'body'],
  ]),
  ...all('shoulders', [
    ['shoulder-press-dumbbell', 'Shoulder press', 'dumbbell'],
    ['shoulder-press-machine', 'Shoulder press machine', 'machine'],
    ['overhead-press', 'Overhead press', 'barbell'],
    ['lateral-raise', 'Lateral raise', 'dumbbell'],
    ['front-raise', 'Front raise', 'dumbbell'],
    ['face-pull', 'Face pull', 'cable'],
    ['rear-delt-fly', 'Rear delt fly', 'machine'],
  ]),
  ...all('arms', [
    ['dumbbell-curl', 'Dumbbell curl', 'dumbbell'],
    ['hammer-curl', 'Hammer curl', 'dumbbell'],
    ['barbell-curl', 'Barbell curl', 'barbell'],
    ['preacher-curl', 'Preacher curl', 'machine'],
    ['cable-curl', 'Cable curl', 'cable'],
    ['arm-curl-machine', 'Arm curl machine', 'machine'],
    ['wrist-curl', 'Wrist curl', 'dumbbell'],
    ['tricep-pulldown', 'Tricep pulldown', 'cable'],
    ['tricep-extension', 'Tricep extension', 'machine'],
  ]),
  ...all('legs', [
    ['squat', 'Squat', 'barbell'],
    ['dumbbell-squat', 'Dumbbell squat', 'dumbbell'],
    ['leg-press', 'Leg press', 'machine'],
    ['leg-extension', 'Leg extension', 'machine'],
    ['leg-curl', 'Leg curl', 'machine'],
    ['romanian-deadlift', 'Romanian deadlift', 'barbell'],
    ['lunge', 'Lunge', 'dumbbell'],
    ['calf-raise', 'Calf raise', 'dumbbell'],
    ['hip-abduction', 'Hip abduction', 'machine'],
    ['hip-adduction', 'Hip adduction', 'machine'],
  ]),
  ...all('core', [
    ['abdominal-crunch', 'Abdominal crunch', 'machine'],
    ['hanging-leg-raise', 'Hanging leg raise', 'body'],
    ['sit-up', 'Sit-up', 'body'],
  ]),
];

/** The catalog and the user's own exercises, by name. */
export const allExercises = (own: readonly Exercise[]): Exercise[] =>
  [...CATALOG, ...own].sort((a, b) => a.name.localeCompare(b.name));

const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export const isSameName = (a: string, b: string) => plain(a) === plain(b);

/** Those with every typed word at the start of one of theirs, so "pull lat" finds "Lat pulldown". */
export function searchExercises<T extends Pick<Exercise, 'name'>>(exercises: readonly T[], typed: string): T[] {
  const wanted = plain(typed).split(' ').filter(Boolean);
  return exercises.filter(({ name }) => {
    const words = plain(name).split(' ');
    return wanted.every((start) => words.some((word) => word.startsWith(start)));
  });
}
