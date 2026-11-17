import {
  type CalendarDate,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";

export type LocalDateTime = string & { readonly localDateTime: unique symbol };

const LOCAL_DATE_TIME_TEXT =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function parseLocalDateTime(text: string): LocalDateTime | null {
  const match = LOCAL_DATE_TIME_TEXT.exec(text);
  if (!match?.[1] || !parseCalendarDate(match[1]).ok) {
    return null;
  }
  return text as LocalDateTime;
}

export function localDateTimeOf(
  date: CalendarDate,
  hour: number,
  minute: number,
  second = 0,
): LocalDateTime {
  const text = `${formatCalendarDate(date)}T${pad(hour)}:${pad(minute)}:${pad(second)}`;
  const parsed = parseLocalDateTime(text);
  if (parsed === null) {
    throw new Error(`${text} is not a local date and time`);
  }
  return parsed;
}

export function localDateTimeFromShiftedEpoch(
  epochMilliseconds: number,
): LocalDateTime | null {
  if (!Number.isFinite(epochMilliseconds)) {
    return null;
  }
  const iso = new Date(epochMilliseconds).toISOString();
  return parseLocalDateTime(iso.slice(0, "YYYY-MM-DDTHH:MM:SS".length));
}

export function dateOfLocalDateTime(value: LocalDateTime): CalendarDate {
  const parsed = parseCalendarDate(value.slice(0, "YYYY-MM-DD".length));
  if (!parsed.ok) {
    throw new Error(`${value} does not start with a calendar date`);
  }
  return parsed.value;
}

export function hourOfLocalDateTime(value: LocalDateTime): number {
  return Number(LOCAL_DATE_TIME_TEXT.exec(value)?.[2] ?? 0);
}
