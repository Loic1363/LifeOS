import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { instantOfLocalTime } from "../calendar/local-day.js";
import { MINUTES_PER_DAY } from "../calendar/time-of-day.js";
import type { DayLog } from "./day-log.js";
import { alcoholicDrinksByType } from "./day-totals.js";
import { ALCOHOLIC_DRINK_TYPES } from "./drink-catalog.js";
import { latestOutingEndMinute } from "./outing.js";

export function fallbackDrinkInstant(day: DayLog): Date {
  return instantOfLocalTime(
    day.date,
    latestOutingEndMinute(day.outings) ?? MINUTES_PER_DAY,
  );
}

function hasDrinksWithoutTime(day: DayLog): boolean {
  const drinksByType = alcoholicDrinksByType(day.drinks);
  return ALCOHOLIC_DRINK_TYPES.some(
    (type) => drinksByType[type] > 0 && day.drinkTimes[type].length === 0,
  );
}

export function alcoholicDrinkInstants(day: DayLog): readonly Date[] {
  const recorded = ALCOHOLIC_DRINK_TYPES.flatMap(
    (type) => day.drinkTimes[type],
  );
  return hasDrinksWithoutTime(day)
    ? [...recorded, fallbackDrinkInstant(day)]
    : recorded;
}

interface LatestDrink {
  readonly day: CalendarDate;
  readonly time: number;
}

function latestDrinkOf(day: DayLog, now: Date): LatestDrink | null {
  const times = alcoholicDrinkInstants(day).map((instant) =>
    Math.min(instant.getTime(), now.getTime()),
  );
  return times.length === 0
    ? null
    : { day: day.date, time: Math.max(...times) };
}

function isLaterDrink(candidate: LatestDrink, other: LatestDrink): boolean {
  return (
    candidate.time > other.time ||
    (candidate.time === other.time &&
      compareCalendarDates(candidate.day, other.day) > 0)
  );
}

export function lastDrinkDay(
  days: readonly DayLog[],
  now: Date,
): CalendarDate | null {
  const latest = days.reduce<LatestDrink | null>((last, day) => {
    const drink = latestDrinkOf(day, now);
    return drink !== null && (last === null || isLaterDrink(drink, last))
      ? drink
      : last;
  }, null);
  return latest === null ? null : latest.day;
}
