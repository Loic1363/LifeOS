import {
  type CalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";

export function toDateColumn(date: CalendarDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day));
}

export function fromDateColumn(value: Date): CalendarDate {
  return unsafeCalendarDate(
    value.getUTCFullYear(),
    value.getUTCMonth() + 1,
    value.getUTCDate(),
  );
}

export function fromDecimalColumn(
  value: { toString(): string } | null,
): number | null {
  return value === null ? null : Number(value.toString());
}
