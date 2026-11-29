import { type PlanOccurrence, byDueDate } from "./occurrence.js";

export interface PlanStreak {
  readonly current: number;
  readonly best: number;
}

export const NO_STREAK: PlanStreak = { current: 0, best: 0 };

export function streakOf(occurrences: readonly PlanOccurrence[]): PlanStreak {
  let current = 0;
  let best = 0;
  for (const occurrence of [...occurrences].sort(byDueDate)) {
    if (occurrence.state === "done") {
      current += 1;
      best = Math.max(best, current);
    } else if (occurrence.state === "missed") {
      current = 0;
    }
  }
  return { current, best };
}
