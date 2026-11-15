import type { CalendarDate } from "../calendar/calendar-date.js";
import { WEEKLY_NEW_SENSES_DEFAULT } from "../goals/goals.js";
import type { ScoreWindow } from "./score-window.js";
import {
  type WeeklyCappedCriterion,
  weeklyCappedCriterion,
} from "./weekly-capped.js";

export type VocabularyCriterion = WeeklyCappedCriterion<"vocabulary">;

export function vocabularyCriterion(
  senseDays: readonly CalendarDate[],
  window: ScoreWindow,
  weeklyTarget: number | null,
): VocabularyCriterion {
  return weeklyCappedCriterion(
    "vocabulary",
    senseDays.map((date) => ({ date, count: 1 })),
    window,
    weeklyTarget ?? WEEKLY_NEW_SENSES_DEFAULT,
  );
}
