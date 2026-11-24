import { addDays } from "../calendar/calendar-date.js";
import {
  instantOfLocalTime,
  localCalendarDate,
} from "../calendar/local-day.js";
import { MINUTES_PER_HOUR } from "../calendar/time-of-day.js";

export const DEFAULT_BACKUP_TIME = "03:30";

const TIME_TEXT = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function readBackupTime(text: string): number | null {
  const match = TIME_TEXT.exec(text.trim());
  if (match === null) {
    return null;
  }
  return Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

export function nextDailyRun(
  now: Date,
  minuteOfDay: number,
  timeZone: string,
): Date {
  const today = localCalendarDate(now, timeZone);
  const todayRun = instantOfLocalTime(today, minuteOfDay, timeZone);
  return todayRun.getTime() > now.getTime()
    ? todayRun
    : instantOfLocalTime(addDays(today, 1), minuteOfDay, timeZone);
}
