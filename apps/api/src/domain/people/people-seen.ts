import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import type { DayLog } from "../day/day-log.js";
import { normalizePersonName } from "./person-name.js";

export const PEOPLE_SEEN_WINDOW_DAYS = 30;

export interface PeopleSeenWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface PersonSeen {
  readonly name: string;
  readonly outings: number;
}

export function peopleSeenWindowEndingOn(date: CalendarDate): PeopleSeenWindow {
  return { from: addDays(date, 1 - PEOPLE_SEEN_WINDOW_DAYS), to: date };
}

function isInside(date: CalendarDate, window: PeopleSeenWindow): boolean {
  return (
    compareCalendarDates(date, window.from) >= 0 &&
    compareCalendarDates(date, window.to) <= 0
  );
}

function mostSeenFirst(left: PersonSeen, right: PersonSeen): number {
  return (
    right.outings - left.outings ||
    left.name.localeCompare(right.name, "en", { sensitivity: "base" })
  );
}

export function peopleSeen(
  days: readonly DayLog[],
  window: PeopleSeenWindow,
): readonly PersonSeen[] {
  const seen = new Map<string, PersonSeen>();
  for (const day of days) {
    if (!isInside(day.date, window)) {
      continue;
    }
    for (const outing of day.outings) {
      for (const name of outing.people) {
        const key = normalizePersonName(name);
        const known = seen.get(key);
        seen.set(key, {
          name: known?.name ?? name,
          outings: (known?.outings ?? 0) + 1,
        });
      }
    }
  }
  return [...seen.values()].sort(mostSeenFirst);
}
