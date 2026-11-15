import { type CalendarDate, nextDay } from "../calendar/calendar-date.js";
import { ENTRY_DAY_START_MINUTE } from "../calendar/entry-date.js";
import { instantOfLocalTime } from "../calendar/local-day.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import { alcoholicDrinksByType } from "./day-totals.js";
import {
  ALCOHOLIC_DRINK_TYPES,
  type AlcoholicDrinkType,
} from "./drink-catalog.js";
import type { DrinkServing } from "./drink-serving.js";

export const LOG_DAY_START_MINUTE = ENTRY_DAY_START_MINUTE;

export type DrinkTimes = Readonly<Record<AlcoholicDrinkType, readonly Date[]>>;

export const NO_DRINK_TIMES: DrinkTimes = { beer: [], wine: [], spirits: [] };

export interface LogDayWindow {
  readonly from: Date;
  readonly to: Date;
}

export interface DrinkTimesContext {
  readonly date: CalendarDate;
  readonly drinks: readonly DrinkServing[];
  readonly now: Date;
}

export function logDayWindow(date: CalendarDate): LogDayWindow {
  return {
    from: instantOfLocalTime(date, LOG_DAY_START_MINUTE),
    to: instantOfLocalTime(nextDay(date), LOG_DAY_START_MINUTE),
  };
}

export function isWithinLogDay(instant: Date, date: CalendarDate): boolean {
  const window = logDayWindow(date);
  return (
    instant.getTime() >= window.from.getTime() &&
    instant.getTime() < window.to.getTime()
  );
}

function cappedAt(instant: Date, now: Date): Date {
  return instant.getTime() > now.getTime() ? now : instant;
}

function inTimeOrder(left: Date, right: Date): number {
  return left.getTime() - right.getTime();
}

function recordableTimes(
  instants: readonly Date[],
  { date, now }: DrinkTimesContext,
): readonly Date[] {
  return instants
    .map((instant) => cappedAt(instant, now))
    .filter((instant) => isWithinLogDay(instant, date))
    .sort(inTimeOrder);
}

export function createDrinkTimes(
  draft: DrinkTimes,
  context: DrinkTimesContext,
  path: readonly string[] = [],
): Validated<DrinkTimes> {
  const collector = new IssueCollector();
  const drinksByType = alcoholicDrinksByType(context.drinks);
  const times = {} as Record<AlcoholicDrinkType, readonly Date[]>;
  for (const type of ALCOHOLIC_DRINK_TYPES) {
    times[type] = recordableTimes(draft[type], context);
    if (times[type].length > drinksByType[type]) {
      collector.add(
        [...path, type],
        `holds ${String(times[type].length)} times for ${String(drinksByType[type])} drinks`,
      );
    }
  }
  return collector.result(() => times);
}

export function hasDrinkTimes(times: DrinkTimes): boolean {
  return ALCOHOLIC_DRINK_TYPES.some((type) => times[type].length > 0);
}
