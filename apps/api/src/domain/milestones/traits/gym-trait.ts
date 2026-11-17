import type { CalendarDate } from "../../calendar/calendar-date.js";
import { type DayLog, isLogged } from "../../day/day-log.js";
import { WEEKLY_GYM_SESSIONS_DEFAULT } from "../../goals/goals.js";
import { type DaySets, sessionsBetween } from "../../gym/gym-session.js";
import { NO_DATA, type TraitReading, measured } from "./trait.js";
import { isInside, perWeek, windowOfWeeks } from "./trait-window.js";

export const GYM_WINDOW_WEEKS = 4;
export const GYM_MIDDLE_FROM_SHARE = 1 / 3;
export const GYM_DEFINED_FROM_SHARE = 5 / 6;

export function gymReading(
  gymDays: readonly DaySets[],
  days: readonly DayLog[],
  weeklySessionsTarget: number | null,
  weekEnd: CalendarDate,
): TraitReading {
  const window = windowOfWeeks(weekEnd, GYM_WINDOW_WEEKS);
  const used =
    gymDays.some((day) => isInside(day.date, window)) ||
    days.some((day) => isInside(day.date, window) && isLogged(day));
  if (!used) {
    return NO_DATA;
  }
  const target = weeklySessionsTarget ?? WEEKLY_GYM_SESSIONS_DEFAULT;
  return measured(
    perWeek(sessionsBetween(gymDays, window.from, window.to), window),
    target * GYM_MIDDLE_FROM_SHARE,
    target * GYM_DEFINED_FROM_SHARE,
  );
}
