import { addDays } from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  formatIsoWeek,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import { type DayLog, isLogged } from "../day/day-log.js";
import { containsAlcohol } from "../day/day-totals.js";

export const ALCOHOL_FREE_WEEKS_LOOKBACK = 52;

function daysByWeek(
  days: readonly DayLog[],
): ReadonlyMap<string, readonly DayLog[]> {
  const weeks = new Map<string, DayLog[]>();
  for (const day of days) {
    const key = formatIsoWeek(isoWeekOf(day.date));
    weeks.set(key, [...(weeks.get(key) ?? []), day]);
  }
  return weeks;
}

export function isAlcoholFreeWeek(days: readonly DayLog[]): boolean {
  return (
    days.some(isLogged) && !days.some((day) => day.drinks.some(containsAlcohol))
  );
}

function previousWeek(week: IsoWeek): IsoWeek {
  return isoWeekOf(addDays(isoWeekStart(week), -DAYS_PER_WEEK));
}

export function alcoholFreeWeeksInARow(
  days: readonly DayLog[],
  week: IsoWeek,
): number {
  const weeks = daysByWeek(days);
  let count = 0;
  for (
    let current = week;
    count <= ALCOHOL_FREE_WEEKS_LOOKBACK &&
    isAlcoholFreeWeek(weeks.get(formatIsoWeek(current)) ?? []);
    current = previousWeek(current)
  ) {
    count += 1;
  }
  return count;
}
