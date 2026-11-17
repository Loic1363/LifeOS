import type { CalendarDate } from "../../calendar/calendar-date.js";
import { type DayLog, isLogged } from "../../day/day-log.js";
import { WEEKLY_OUTINGS_DEFAULT } from "../../goals/goals.js";
import { NO_DATA, type TraitReading, measured } from "./trait.js";
import { isInside, perWeek, windowOfWeeks } from "./trait-window.js";

export const SOCIAL_WINDOW_WEEKS = 4;
export const SOCIAL_NEUTRAL_FROM_SHARE = 0.25;
export const SOCIAL_UPRIGHT_FROM_SHARE = 0.75;

export function socialReading(
  days: readonly DayLog[],
  weeklyOutingsTarget: number | null,
  weekEnd: CalendarDate,
): TraitReading {
  const window = windowOfWeeks(weekEnd, SOCIAL_WINDOW_WEEKS);
  const logged = days.filter(
    (day) => isInside(day.date, window) && isLogged(day),
  );
  if (logged.length === 0) {
    return NO_DATA;
  }
  const outings = logged.reduce((total, day) => total + day.outings.length, 0);
  const target = weeklyOutingsTarget ?? WEEKLY_OUTINGS_DEFAULT;
  return measured(
    perWeek(outings, window),
    target * SOCIAL_NEUTRAL_FROM_SHARE,
    target * SOCIAL_UPRIGHT_FROM_SHARE,
  );
}
