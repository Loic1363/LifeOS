import type { CalendarDateText } from "@lifeos/contracts";

export const TIME_ZONE = "Europe/Brussels";

const MINUTES_PER_HOUR = 60;
const OFFSET_CORRECTIONS = 2;

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export interface LocalMoment {
  readonly date: CalendarDateText;
  readonly minute: number;
}

export interface WallTime {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export function brusselsWallTime(instant: Date): WallTime {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(instant)) {
    parts[part.type] = Number(part.value);
  }
  return {
    year: parts["year"] ?? 0,
    month: parts["month"] ?? 1,
    day: parts["day"] ?? 1,
    hour: parts["hour"] ?? 0,
    minute: parts["minute"] ?? 0,
    second: parts["second"] ?? 0,
  };
}

function asUtc(wall: WallTime): number {
  return Date.UTC(
    wall.year,
    wall.month - 1,
    wall.day,
    wall.hour,
    wall.minute,
    wall.second,
  );
}

export function instantOfBrusselsTime(wall: WallTime): Date {
  const wanted = asUtc(wall);
  let instant = wanted;
  for (let correction = 0; correction < OFFSET_CORRECTIONS; correction += 1) {
    instant += wanted - asUtc(brusselsWallTime(new Date(instant)));
  }
  return new Date(instant);
}

export function brusselsDateOf(wall: WallTime): CalendarDateText {
  return `${String(wall.year).padStart(4, "0")}-${twoDigits(wall.month)}-${twoDigits(wall.day)}`;
}

export function brusselsMoment(instant: Date): LocalMoment {
  const wall = brusselsWallTime(instant);
  return {
    date: brusselsDateOf(wall),
    minute: wall.hour * MINUTES_PER_HOUR + wall.minute,
  };
}
