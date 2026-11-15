import type { CalendarDateText, IsoWeekText } from "@lifeos/contracts";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;
const THURSDAY_OFFSET = 3;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

function toUtcDate(day: CalendarDateText): Date {
  const [year = 0, month = 1, dayOfMonth = 1] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, dayOfMonth));
}

function fromUtcDate(date: Date): CalendarDateText {
  return `${String(date.getUTCFullYear())}-${twoDigits(date.getUTCMonth() + 1)}-${twoDigits(date.getUTCDate())}`;
}

export function addDays(day: CalendarDateText, days: number): CalendarDateText {
  return fromUtcDate(
    new Date(toUtcDate(day).getTime() + days * MILLISECONDS_PER_DAY),
  );
}

export function isBefore(
  day: CalendarDateText,
  other: CalendarDateText,
): boolean {
  return day < other;
}

export function isAfter(
  day: CalendarDateText,
  other: CalendarDateText,
): boolean {
  return day > other;
}

export function earlierOf(
  day: CalendarDateText,
  other: CalendarDateText,
): CalendarDateText {
  return isBefore(day, other) ? day : other;
}

export function toLocalDate(day: CalendarDateText): Date {
  const [year = 0, month = 1, dayOfMonth = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, dayOfMonth);
}

export function isoWeekOf(day: CalendarDateText): IsoWeekText {
  const date = toUtcDate(day);
  const daysSinceMonday =
    (date.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const thursday = new Date(
    date.getTime() + (THURSDAY_OFFSET - daysSinceMonday) * MILLISECONDS_PER_DAY,
  );
  const year = thursday.getUTCFullYear();
  const daysIntoYear = Math.floor(
    (thursday.getTime() - Date.UTC(year, 0, 1)) / MILLISECONDS_PER_DAY,
  );
  const week = Math.floor(daysIntoYear / DAYS_PER_WEEK) + 1;
  return `${String(year)}-W${twoDigits(week)}`;
}

export function daysBetween(
  from: CalendarDateText,
  to: CalendarDateText,
): number {
  return Math.round(
    (toUtcDate(to).getTime() - toUtcDate(from).getTime()) /
      MILLISECONDS_PER_DAY,
  );
}

export function weekStartOf(day: CalendarDateText): CalendarDateText {
  const daysSinceMonday =
    (toUtcDate(day).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return addDays(day, -daysSinceMonday);
}

export function isoWeekStart(isoWeek: IsoWeekText): CalendarDateText {
  const [year = "0", week = "1"] = isoWeek.split("-W");
  const firstWeekStart = weekStartOf(`${year}-01-04`);
  return addDays(firstWeekStart, (Number(week) - 1) * DAYS_PER_WEEK);
}

export function addWeeks(isoWeek: IsoWeekText, weeks: number): IsoWeekText {
  return isoWeekOf(addDays(isoWeekStart(isoWeek), weeks * DAYS_PER_WEEK));
}

const MONTHS_PER_YEAR = 12;

function monthIndexOf(day: CalendarDateText): number {
  const date = toUtcDate(day);
  return date.getUTCFullYear() * MONTHS_PER_YEAR + date.getUTCMonth();
}

function daysInMonthIndex(index: number): number {
  return new Date(
    Date.UTC(
      Math.floor(index / MONTHS_PER_YEAR),
      (index % MONTHS_PER_YEAR) + 1,
      0,
    ),
  ).getUTCDate();
}

export function monthStartOf(day: CalendarDateText): CalendarDateText {
  const date = toUtcDate(day);
  return fromUtcDate(
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)),
  );
}

export function monthEndOf(day: CalendarDateText): CalendarDateText {
  const index = monthIndexOf(day);
  return addDays(monthStartOf(day), daysInMonthIndex(index) - 1);
}

export function addMonths(
  day: CalendarDateText,
  months: number,
): CalendarDateText {
  const index = monthIndexOf(day) + months;
  const dayOfMonth = Math.min(
    toUtcDate(day).getUTCDate(),
    daysInMonthIndex(index),
  );
  return fromUtcDate(
    new Date(
      Date.UTC(
        Math.floor(index / MONTHS_PER_YEAR),
        index % MONTHS_PER_YEAR,
        dayOfMonth,
      ),
    ),
  );
}

export function isoWeekdayOf(day: CalendarDateText): number {
  return ((toUtcDate(day).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK) + 1;
}
