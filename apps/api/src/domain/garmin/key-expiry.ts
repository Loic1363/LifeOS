import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";

export function keyDaysLeft(
  expiresOn: CalendarDate | null,
  today: CalendarDate,
): number | null {
  return expiresOn === null ? null : daysBetween(today, expiresOn);
}
