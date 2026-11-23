import { type CalendarDate, unsafeCalendarDate } from "./calendar-date.js";
import { MINUTES_PER_HOUR } from "./time-of-day.js";

export const TIME_ZONE = "Europe/Brussels";

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatterOf(timeZone: string): Intl.DateTimeFormat {
  const known = partsFormatters.get(timeZone);
  if (known !== undefined) {
    return known;
  }
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  partsFormatters.set(timeZone, formatter);
  return formatter;
}

type LocalParts = Readonly<Record<string, number>>;

function localParts(instant: Date, timeZone: string): LocalParts {
  const parts: Record<string, number> = {};
  for (const part of partsFormatterOf(timeZone).formatToParts(instant)) {
    if (part.type !== "literal") {
      parts[part.type] = Number(part.value);
    }
  }
  return parts;
}

function requirePart(parts: LocalParts, name: string): number {
  const value = parts[name];
  if (value === undefined || !Number.isFinite(value)) {
    throw new Error(`The local clock did not provide ${name}`);
  }
  return value;
}

export function localCalendarDate(
  instant: Date,
  timeZone: string = TIME_ZONE,
): CalendarDate {
  const parts = localParts(instant, timeZone);
  return unsafeCalendarDate(
    requirePart(parts, "year"),
    requirePart(parts, "month"),
    requirePart(parts, "day"),
  );
}

export function localMinuteOfDay(
  instant: Date,
  timeZone: string = TIME_ZONE,
): number {
  const parts = localParts(instant, timeZone);
  return (
    requirePart(parts, "hour") * MINUTES_PER_HOUR + requirePart(parts, "minute")
  );
}

const MILLISECONDS_PER_MINUTE = 60_000;
const OFFSET_CORRECTIONS = 2;

function shownWallTime(instant: Date, timeZone: string): number {
  const parts = localParts(instant, timeZone);
  return Date.UTC(
    requirePart(parts, "year"),
    requirePart(parts, "month") - 1,
    requirePart(parts, "day"),
    requirePart(parts, "hour"),
    requirePart(parts, "minute"),
  );
}

export function instantOfLocalTime(
  date: CalendarDate,
  minuteOfDay: number,
  timeZone: string = TIME_ZONE,
): Date {
  const wallTime =
    Date.UTC(date.year, date.month - 1, date.day) +
    minuteOfDay * MILLISECONDS_PER_MINUTE;
  let instant = wallTime;
  for (let correction = 0; correction < OFFSET_CORRECTIONS; correction += 1) {
    instant += wallTime - shownWallTime(new Date(instant), timeZone);
  }
  return new Date(instant);
}
