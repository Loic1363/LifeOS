import { type Validated, invalidField, valid } from "../validation/issue.js";
import {
  type CalendarDate,
  addDays,
  dayOfYear,
  toDayNumber,
  unsafeCalendarDate,
} from "./calendar-date.js";

export interface IsoWeek {
  readonly year: number;
  readonly week: number;
}

export const DAYS_PER_WEEK = 7;
export const ISO_WEEK_MIN = 1;
export const ISO_WEEK_MAX = 53;

const ISO_WEEK_TEXT = /^(\d{4})-W(\d{2})$/;
const THURSDAY = 4;

function januaryFirstWeekday(year: number): number {
  return (
    (year +
      Math.floor(year / 4) -
      Math.floor(year / 100) +
      Math.floor(year / 400)) %
    7
  );
}

export function isoWeeksInYear(year: number): number {
  return januaryFirstWeekday(year) === 4 || januaryFirstWeekday(year - 1) === 3
    ? 53
    : 52;
}

export function isoWeekday(date: CalendarDate): number {
  return ((toDayNumber(date) + 3) % 7) + 1;
}

export function isoWeek(
  year: number,
  week: number,
  path: readonly string[] = [],
): Validated<IsoWeek> {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(week) ||
    week < ISO_WEEK_MIN ||
    week > isoWeeksInYear(year)
  ) {
    return invalidField(
      path,
      `must be an existing ISO week: ${String(year)} has ${String(isoWeeksInYear(year))} weeks`,
    );
  }
  return valid({ year, week });
}

export function parseIsoWeek(
  text: string,
  path: readonly string[] = [],
): Validated<IsoWeek> {
  const match = ISO_WEEK_TEXT.exec(text);
  if (!match) {
    return invalidField(path, "must be an ISO week in YYYY-Www format");
  }
  const [, year, week] = match;
  return isoWeek(Number(year), Number(week), path);
}

export function formatIsoWeek(week: IsoWeek): string {
  return `${String(week.year).padStart(4, "0")}-W${String(week.week).padStart(2, "0")}`;
}

export function isoWeekOf(date: CalendarDate): IsoWeek {
  const thursday = addDays(date, THURSDAY - isoWeekday(date));
  return {
    year: thursday.year,
    week: Math.floor((dayOfYear(thursday) - 1) / DAYS_PER_WEEK) + 1,
  };
}

export function isoWeekStart(week: IsoWeek): CalendarDate {
  const januaryFourth = unsafeCalendarDate(week.year, 1, 4);
  const firstMonday = addDays(januaryFourth, 1 - isoWeekday(januaryFourth));
  return addDays(firstMonday, (week.week - 1) * DAYS_PER_WEEK);
}

export function isoWeekEnd(week: IsoWeek): CalendarDate {
  return addDays(isoWeekStart(week), DAYS_PER_WEEK - 1);
}

export function isoWeeksEqual(left: IsoWeek, right: IsoWeek): boolean {
  return left.year === right.year && left.week === right.week;
}
