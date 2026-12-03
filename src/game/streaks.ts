import { addDays } from "./day";

export interface StreakState {
  currentStreak: number;
  bestStreak: number;
  lastCompleteDate: string | null;
}

/**
 * Apply a finished dive on `date`. A dive counts toward the streak when it is
 * finished with at least one valid answer. Idempotent for the same date.
 */
export function applyCompletedDive(s: StreakState, date: string, hadValidAnswer: boolean): StreakState {
  if (!hadValidAnswer) return s;
  if (s.lastCompleteDate === date) return s;
  const continues = s.lastCompleteDate === addDays(date, -1);
  const current = continues ? s.currentStreak + 1 : 1;
  return { currentStreak: current, bestStreak: Math.max(s.bestStreak, current), lastCompleteDate: date };
}

/** Streak as seen today: broken if the last complete dive is older than yesterday. */
export function visibleStreak(s: StreakState, today: string): number {
  if (!s.lastCompleteDate) return 0;
  if (s.lastCompleteDate === today || s.lastCompleteDate === addDays(today, -1)) return s.currentStreak;
  return 0;
}
