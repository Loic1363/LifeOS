import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
  parseIsoWeek,
} from "../../domain/calendar/iso-week.js";
import type { DayLog } from "../../domain/day/day-log.js";
import { ALCOHOL_FREE_WEEKS_LOOKBACK } from "../../domain/goals/alcohol-free-weeks.js";
import type { Goals } from "../../domain/goals/goals.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { GoalsRepository } from "./goals-repository.js";

export interface LoadedWeeks {
  readonly days: readonly DayLog[];
  readonly weightBeforeDays: number | null;
  readonly goals: Goals;
}

export function requireIsoWeek(text: string, path: readonly string[]): IsoWeek {
  const parsed = parseIsoWeek(text, path);
  if (!parsed.ok) {
    throw new InvalidInputError(parsed.issues);
  }
  return parsed.value;
}

export function isInProgress(week: IsoWeek, today: CalendarDate): boolean {
  return (
    compareCalendarDates(isoWeekStart(week), today) <= 0 &&
    compareCalendarDates(today, isoWeekEnd(week)) <= 0
  );
}

export function comparedThroughFor(
  week: IsoWeek,
  today: CalendarDate,
  requested?: CalendarDate,
): CalendarDate {
  return isInProgress(week, today) ? (requested ?? today) : isoWeekEnd(week);
}

function laterOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) >= 0 ? left : right;
}

async function alcoholFreeWeeksFrom(
  dayLogs: DayLogRepository,
  first: IsoWeek,
): Promise<CalendarDate> {
  const firstDay = isoWeekStart(first);
  const comparedFrom = addDays(firstDay, -DAYS_PER_WEEK);
  const lookbackFrom = addDays(
    firstDay,
    -ALCOHOL_FREE_WEEKS_LOOKBACK * DAYS_PER_WEEK,
  );
  const lastDrink = await dayLogs.findLastAlcoholicDrinkOnOrBefore(
    addDays(comparedFrom, -1),
  );
  return lastDrink === null
    ? lookbackFrom
    : laterOf(lookbackFrom, isoWeekStart(isoWeekOf(lastDrink)));
}

export async function loadWeeks(
  dayLogs: DayLogRepository,
  goals: GoalsRepository,
  first: IsoWeek,
  last: IsoWeek,
): Promise<LoadedWeeks> {
  const earliestDay = await alcoholFreeWeeksFrom(dayLogs, first);
  const [days, weightBeforeDays, loadedGoals] = await Promise.all([
    dayLogs.findRange(earliestDay, isoWeekEnd(last)),
    dayLogs.findLatestWeightBefore(earliestDay),
    goals.load(),
  ]);
  return { days, weightBeforeDays, goals: loadedGoals };
}
