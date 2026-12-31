import { addDays, startOfWeek, type LocalDate, type WeekStart } from './localDate';
import { MUSCLES, type Goal, type Muscle } from './training';

/** A set with what a week needs to know about it. */
export interface WeekSet {
  date: LocalDate;
  muscle: Muscle;
  /** Zero for machines with plain numbers. */
  kg: number;
}

export interface Week {
  start: LocalDate;
  sets: Record<Muscle, number>;
  kg: number;
}

/** The last `count` weeks up to today's, oldest first. Weeks without training are there too. */
export function weeksOf(sets: readonly WeekSet[], today: LocalDate, count: number, weekStart: WeekStart): Week[] {
  const last = startOfWeek(today, weekStart);
  const weeks = Array.from({ length: count }, (_, i): Week => ({
    start: addDays(last, (i - count + 1) * 7),
    sets: Object.fromEntries(MUSCLES.map((muscle) => [muscle, 0])) as Record<Muscle, number>,
    kg: 0,
  }));
  const byStart = new Map(weeks.map((week) => [week.start, week]));
  for (const { date, muscle, kg } of sets) {
    const week = byStart.get(startOfWeek(date, weekStart));
    if (!week) continue;
    week.sets[muscle] += 1;
    week.kg += kg;
  }
  return weeks;
}

/** Used until there is a trained week to go by. */
const FIRST_GOAL = 8;

/**
 * The user's own goal, or else what the finished weeks averaged. Weeks off are left out, as they say nothing about
 * what is normal. The last week given is the current one.
 */
export function goalFor(muscle: Muscle, goals: readonly Goal[], weeks: readonly Week[]): number {
  const own = goals.find((goal) => goal.muscle === muscle);
  if (own) return own.sets;
  const trained = weeks.slice(0, -1).filter((week) => Object.values(week.sets).some((n) => n > 0));
  if (!trained.length) return FIRST_GOAL;
  return Math.max(1, Math.round(trained.reduce((sum, week) => sum + week.sets[muscle], 0) / trained.length));
}
