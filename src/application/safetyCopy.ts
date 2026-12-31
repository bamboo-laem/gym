import { localDateOf, startOfWeek } from '../domain/localDate';
import type { CopyInfo, CopyReason, SafetyCopy, Snapshot } from './ports';
import { writeBackup } from './writeBackup';

const NEWEST = 3;
const WEEKS = 3;

/** Null when nothing was logged: an empty copy protects nothing and would push out a good one. */
export function makeCopy(snapshot: Snapshot, reason: CopyReason, now: Date): SafetyCopy | null {
  const { workouts, sets } = snapshot;
  if (sets.length === 0) return null;
  return { madeAt: now.toISOString(), reason, workouts: workouts.length, sets: sets.length, text: writeBackup(snapshot, now) };
}

const weekOf = (copy: CopyInfo) => startOfWeek(localDateOf(new Date(copy.madeAt)), 1);

/**
 * Keeps the newest copies, the last one of each recent week, and the one with the most history. The last
 * rule is for a loss that goes unnoticed while new, almost empty copies are being made.
 */
export function copiesToDrop(newestFirst: CopyInfo[]): number[] {
  const lastOfWeek = newestFirst.filter((copy, i) => i === 0 || weekOf(copy) !== weekOf(newestFirst[i - 1]!));
  const most = Math.max(...newestFirst.map((copy) => copy.sets));
  const fullest = newestFirst.find((copy) => copy.sets === most);
  const kept = new Set([...newestFirst.slice(0, NEWEST), ...lastOfWeek.slice(0, WEEKS), fullest]);
  return newestFirst.filter((copy) => !kept.has(copy)).map((copy) => copy.id);
}
