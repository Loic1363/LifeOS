import type { DayLog } from "../day/day-log.js";
import { WEEKLY_OUTINGS_DEFAULT } from "../goals/goals.js";
import type { ScoreWindow } from "./score-window.js";
import {
  type WeeklyCappedCriterion,
  weeklyCappedCriterion,
} from "./weekly-capped.js";

export type OutingsCriterion = WeeklyCappedCriterion<"outings">;

export function outingsCriterion(
  days: readonly DayLog[],
  window: ScoreWindow,
  weeklyTarget: number | null,
): OutingsCriterion {
  return weeklyCappedCriterion(
    "outings",
    days.map((day) => ({ date: day.date, count: day.outings.length })),
    window,
    weeklyTarget ?? WEEKLY_OUTINGS_DEFAULT,
  );
}
