import {
  brusselsWallTime,
  instantOfBrusselsTime,
  type WallTime,
} from "./brussels-time";

export interface StretchParts {
  readonly months: number;
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

const MONTHS_PER_YEAR = 12;
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MILLISECONDS_PER_DAY = 86_400_000;

const NO_STRETCH: StretchParts = {
  months: 0,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

function monthIndexOf(wall: WallTime): number {
  return wall.year * MONTHS_PER_YEAR + wall.month - 1;
}

function daysInMonth(monthIndex: number): number {
  return new Date(
    Date.UTC(
      Math.floor(monthIndex / MONTHS_PER_YEAR),
      (monthIndex % MONTHS_PER_YEAR) + 1,
      0,
    ),
  ).getUTCDate();
}

function monthsLater(wall: WallTime, months: number): WallTime {
  const monthIndex = monthIndexOf(wall) + months;
  return {
    ...wall,
    year: Math.floor(monthIndex / MONTHS_PER_YEAR),
    month: (monthIndex % MONTHS_PER_YEAR) + 1,
    day: Math.min(wall.day, daysInMonth(monthIndex)),
  };
}

function daysLater(wall: WallTime, days: number): WallTime {
  return { ...wall, day: wall.day + days };
}

function dayNumberOf(wall: WallTime): number {
  return Date.UTC(wall.year, wall.month - 1, wall.day) / MILLISECONDS_PER_DAY;
}

function isAfter(wall: WallTime, instant: Date): boolean {
  return instantOfBrusselsTime(wall).getTime() > instant.getTime();
}

function wholeMonths(from: WallTime, to: WallTime, now: Date): number {
  const months = monthIndexOf(to) - monthIndexOf(from);
  return isAfter(monthsLater(from, months), now) ? months - 1 : months;
}

function wholeDays(anchor: WallTime, to: WallTime, now: Date): number {
  const days = dayNumberOf(to) - dayNumberOf(anchor);
  return isAfter(daysLater(anchor, days), now) ? days - 1 : days;
}

export function stretchParts(start: Date, now: Date): StretchParts {
  if (now.getTime() <= start.getTime()) {
    return NO_STRETCH;
  }
  const from = brusselsWallTime(start);
  const to = brusselsWallTime(now);
  const months = wholeMonths(from, to, now);
  const monthAnchor = monthsLater(from, months);
  const days = wholeDays(monthAnchor, to, now);
  const anchor = instantOfBrusselsTime(daysLater(monthAnchor, days));
  const seconds = Math.floor(
    (now.getTime() - anchor.getTime()) / MILLISECONDS_PER_SECOND,
  );
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  return {
    months,
    days,
    hours: Math.floor(minutes / MINUTES_PER_HOUR),
    minutes: minutes % MINUTES_PER_HOUR,
    seconds: seconds % SECONDS_PER_MINUTE,
  };
}
