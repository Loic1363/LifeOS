import { type CalendarDate, unsafeCalendarDate } from "./calendar-date.js";
import { MINUTES_PER_HOUR } from "./time-of-day.js";

export const TIME_ZONE = "Europe/Brussels";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

type LocalParts = Readonly<Record<string, number>>;

function localParts(instant: Date): LocalParts {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(instant)) {
    if (part.type !== "literal") {
      parts[part.type] = Number(part.value);
    }
  }
  return parts;
}

function requirePart(parts: LocalParts, name: string): number {
  const value = parts[name];
  if (value === undefined || !Number.isFinite(value)) {
    throw new Error(`The ${TIME_ZONE} clock did not provide ${name}`);
  }
  return value;
}

export function localCalendarDate(instant: Date): CalendarDate {
  const parts = localParts(instant);
  return unsafeCalendarDate(
    requirePart(parts, "year"),
    requirePart(parts, "month"),
    requirePart(parts, "day"),
  );
}

export function localMinuteOfDay(instant: Date): number {
  const parts = localParts(instant);
  return (
    requirePart(parts, "hour") * MINUTES_PER_HOUR + requirePart(parts, "minute")
  );
}

const MILLISECONDS_PER_MINUTE = 60_000;
const OFFSET_CORRECTIONS = 2;

function shownWallTime(instant: Date): number {
  const parts = localParts(instant);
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
): Date {
  const wallTime =
    Date.UTC(date.year, date.month - 1, date.day) +
    minuteOfDay * MILLISECONDS_PER_MINUTE;
  let instant = wallTime;
  for (let correction = 0; correction < OFFSET_CORRECTIONS; correction += 1) {
    instant += wallTime - shownWallTime(new Date(instant));
  }
  return new Date(instant);
}
