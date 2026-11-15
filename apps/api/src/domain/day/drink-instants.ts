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
