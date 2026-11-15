import { type Validated, invalidField, valid } from "../validation/issue.js";

export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export const CALENDAR_DATE_MIN_YEAR = 1;
export const CALENDAR_DATE_MAX_YEAR = 9999;

const MILLISECONDS_PER_DAY = 86_400_000;
const CALENDAR_DATE_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  const lengths = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return lengths[month - 1] ?? 0;
}

function isValidCalendarDate(
  year: number,
  month: number,
  day: number,
): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= CALENDAR_DATE_MIN_YEAR &&
    year <= CALENDAR_DATE_MAX_YEAR &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

export function calendarDate(
  year: number,
  month: number,
  day: number,
  path: readonly string[] = [],
): Validated<CalendarDate> {
  if (!isValidCalendarDate(year, month, day)) {
    return invalidField(path, "must be an existing calendar date");
  }
  return valid({ year, month, day });
}

export function unsafeCalendarDate(
  year: number,
  month: number,
  day: number,
): CalendarDate {
  const result = calendarDate(year, month, day);
  if (!result.ok) {
    throw new Error(
      `${String(year)}-${String(month)}-${String(day)} is not an existing calendar date`,
    );
  }
  return result.value;
}

export function parseCalendarDate(
  text: string,
  path: readonly string[] = [],
): Validated<CalendarDate> {
  const match = CALENDAR_DATE_TEXT.exec(text);
  if (!match) {
    return invalidField(path, "must be a calendar date in YYYY-MM-DD format");
  }
  const [, year, month, day] = match;
  return calendarDate(Number(year), Number(month), Number(day), path);
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

export function formatCalendarDate(date: CalendarDate): string {
  return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

export function toDayNumber(date: CalendarDate): number {
  return Date.UTC(date.year, date.month - 1, date.day) / MILLISECONDS_PER_DAY;
}

export function fromDayNumber(dayNumber: number): CalendarDate {
  const instant = new Date(dayNumber * MILLISECONDS_PER_DAY);
  return {
    year: instant.getUTCFullYear(),
    month: instant.getUTCMonth() + 1,
    day: instant.getUTCDate(),
  };
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromDayNumber(toDayNumber(date) + days);
}

export function previousDay(date: CalendarDate): CalendarDate {
  return addDays(date, -1);
}

export function nextDay(date: CalendarDate): CalendarDate {
  return addDays(date, 1);
}

export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return toDayNumber(to) - toDayNumber(from);
}

export function compareCalendarDates(
  left: CalendarDate,
  right: CalendarDate,
): number {
  return toDayNumber(left) - toDayNumber(right);
}

export function calendarDatesEqual(
  left: CalendarDate,
  right: CalendarDate,
): boolean {
  return compareCalendarDates(left, right) === 0;
}

export function calendarDateRange(
  from: CalendarDate,
  to: CalendarDate,
): readonly CalendarDate[] {
  const dates: CalendarDate[] = [];
  for (let day = toDayNumber(from); day <= toDayNumber(to); day += 1) {
    dates.push(fromDayNumber(day));
  }
  return dates;
}

export function dayOfYear(date: CalendarDate): number {
  return daysBetween(unsafeCalendarDate(date.year, 1, 1), date) + 1;
}
