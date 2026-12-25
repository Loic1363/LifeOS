import type { CalendarDate } from "../src/domain/calendar/calendar-date.js";
import {
  MINUTES_PER_DAY,
  parseMinuteOfDay,
} from "../src/domain/calendar/time-of-day.js";
import type {
  SocialOuting,
  SocialPerson,
} from "../src/domain/social/social-outing.js";

export const ROMAIN: SocialPerson = { id: 1, name: "Romain" };
export const SARAH: SocialPerson = { id: 2, name: "Sarah" };
export const THOMAS: SocialPerson = { id: 3, name: "Thomas" };
export const ZOE: SocialPerson = { id: 4, name: "Zoé" };

export interface OutingShape {
  readonly position?: number;
  readonly description?: string;
  readonly start?: string | null;
  readonly end?: string | null;
  readonly people?: readonly SocialPerson[];
}

function minuteOf(text: string): number {
  const parsed = parseMinuteOfDay(text);
  if (!parsed.ok) {
    throw new Error(`not a time: ${text}`);
  }
  return parsed.value;
}

export function socialOuting(
  date: CalendarDate,
  shape: OutingShape = {},
): SocialOuting {
  const start = shape.start === undefined ? null : shape.start;
  const end = shape.end === undefined ? null : shape.end;
  const startMinute = start === null ? null : minuteOf(start);
  const endOfDay = end === null ? null : minuteOf(end);
  const endMinute =
    startMinute === null || endOfDay === null
      ? null
      : endOfDay < startMinute
        ? endOfDay + MINUTES_PER_DAY
        : endOfDay;
  return {
    date,
    position: shape.position ?? 0,
    description: shape.description ?? "Dinner",
    startMinute,
    endMinute,
    people: shape.people ?? [],
  };
}
