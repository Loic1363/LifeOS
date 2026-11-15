import { WEEKLY_GYM_SESSIONS_DEFAULT } from "../goals/goals.js";
import { type DaySets, sessionDays } from "../gym/gym-session.js";
import type { ScoreWindow } from "./score-window.js";
import {
  type WeeklyCappedCriterion,
  weeklyCappedCriterion,
} from "./weekly-capped.js";

export type GymCriterion = WeeklyCappedCriterion<"gym">;

export function gymCriterion(
  days: readonly DaySets[],
  window: ScoreWindow,
  weeklyTarget: number | null,
): GymCriterion {
  return weeklyCappedCriterion(
    "gym",
    sessionDays(days).map((date) => ({ date, count: 1 })),
    window,
    weeklyTarget ?? WEEKLY_GYM_SESSIONS_DEFAULT,
  );
}
