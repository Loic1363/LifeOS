import type { CalendarDate } from "../../calendar/calendar-date.js";
import type { GarminSleep } from "../../garmin/garmin-records.js";
import { isPlausibleNight } from "../../insights/garmin-series.js";
import { NO_DATA, type TraitReading, measured } from "./trait.js";
import { isInside, windowOfWeeks } from "./trait-window.js";

export const SLEEP_WINDOW_WEEKS = 2;
export const SLEEP_LIGHT_SHADOWS_FROM_HOURS = 6;
export const SLEEP_RESTED_FROM_HOURS = 7;

const SECONDS_PER_HOUR = 3600;

export function sleepReading(
  sleeps: readonly GarminSleep[],
  weekEnd: CalendarDate,
): TraitReading {
  const window = windowOfWeeks(weekEnd, SLEEP_WINDOW_WEEKS);
  const seconds = sleeps.flatMap((sleep) =>
    sleep.totalSeconds !== null &&
    isInside(sleep.date, window) &&
    isPlausibleNight(sleep)
      ? [sleep.totalSeconds]
      : [],
  );
  if (seconds.length === 0) {
    return NO_DATA;
  }
  const average =
    seconds.reduce((total, night) => total + night, 0) / seconds.length;
  return measured(
    average / SECONDS_PER_HOUR,
    SLEEP_LIGHT_SHADOWS_FROM_HOURS,
    SLEEP_RESTED_FROM_HOURS,
  );
}
