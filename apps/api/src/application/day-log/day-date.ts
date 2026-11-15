import {
  type CalendarDate,
  compareCalendarDates,
  daysBetween,
  parseCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { localCalendarDate } from "../../domain/calendar/local-day.js";
import type { Clock } from "../clock.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";

export const DAY_RANGE_MAX_DAYS = 366;

export function today(clock: Clock): CalendarDate {
  return localCalendarDate(clock.now());
}

export function requireCalendarDate(
  text: string,
  path: readonly string[],
): CalendarDate {
  const parsed = parseCalendarDate(text, path);
  if (!parsed.ok) {
    throw new InvalidInputError(parsed.issues);
  }
  return parsed.value;
}

export function requireNotInFuture(
  date: CalendarDate,
  clock: Clock,
  path: readonly string[],
): CalendarDate {
  if (compareCalendarDates(date, today(clock)) > 0) {
    throw invalidInput(path, "must not be in the future");
  }
  return date;
}

export function requirePastOrPresentDate(
  text: string,
  clock: Clock,
  path: readonly string[] = ["date"],
): CalendarDate {
  return requireNotInFuture(requireCalendarDate(text, path), clock, path);
}

export function requireDayRange(
  fromText: string,
  toText: string,
  clock: Clock,
  maximumDays: number = DAY_RANGE_MAX_DAYS,
): { from: CalendarDate; to: CalendarDate } {
  const from = requirePastOrPresentDate(fromText, clock, ["from"]);
  const to = requirePastOrPresentDate(toText, clock, ["to"]);
  if (compareCalendarDates(from, to) > 0) {
    throw invalidInput(["to"], "must not be before from");
  }
  if (daysBetween(from, to) + 1 > maximumDays) {
    throw invalidInput(
      ["to"],
      `the range must cover at most ${String(maximumDays)} days`,
    );
  }
  return { from, to };
}
