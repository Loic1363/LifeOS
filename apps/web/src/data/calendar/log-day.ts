import {
  LOG_DAY_START_HOUR,
  type CalendarDateText,
  type TimeOfDayText,
} from "@lifeos/contracts";
import {
  brusselsWallTime,
  instantOfBrusselsTime,
  type WallTime,
} from "./brussels-time";

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export function minuteOfDay(time: TimeOfDayText): number {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  return hour * MINUTES_PER_HOUR + minute;
}

export function minuteOfLogDay(time: TimeOfDayText): number {
  const minute = minuteOfDay(time);
  return minute < LOG_DAY_START_HOUR * MINUTES_PER_HOUR
    ? minute + MINUTES_PER_DAY
    : minute;
}

export function timeOfMinute(minute: number): TimeOfDayText {
  const withinDay =
    ((minute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${twoDigits(Math.floor(withinDay / MINUTES_PER_HOUR))}:${twoDigits(withinDay % MINUTES_PER_HOUR)}`;
}

function logDayStart(date: CalendarDateText, daysLater: number): WallTime {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return {
    year,
    month,
    day: day + daysLater,
    hour: LOG_DAY_START_HOUR,
    minute: 0,
    second: 0,
  };
}

export function isWithinLogDay(instant: Date, date: CalendarDateText): boolean {
  return (
    instant.getTime() >=
      instantOfBrusselsTime(logDayStart(date, 0)).getTime() &&
    instant.getTime() < instantOfBrusselsTime(logDayStart(date, 1)).getTime()
  );
}

export function instantOfLogTime(
  date: CalendarDateText,
  time: TimeOfDayText,
): Date {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  const start = logDayStart(date, hour < LOG_DAY_START_HOUR ? 1 : 0);
  return instantOfBrusselsTime({ ...start, hour, minute });
}

export function logTimeOf(instant: Date): TimeOfDayText {
  const wall = brusselsWallTime(instant);
  return `${twoDigits(wall.hour)}:${twoDigits(wall.minute)}`;
}
