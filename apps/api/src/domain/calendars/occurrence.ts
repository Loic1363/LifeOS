import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
  previousDay,
} from "../calendar/calendar-date.js";
import type { OccurrenceStanding } from "../plans/occurrence-actions.js";
import type { AutomaticSourceKey } from "./automatic-sources.js";

export const OCCURRENCE_KINDS = [
  "event",
  "holiday",
  "run",
  "outing",
  "workout",
  "plan",
] as const;

export type OccurrenceKind = (typeof OCCURRENCE_KINDS)[number];

export interface RunFigures {
  readonly distanceM: number | null;
  readonly durationSeconds: number | null;
  readonly paceSecondsPerKm: number | null;
}

export interface Occurrence {
  readonly key: string;
  readonly kind: OccurrenceKind;
  readonly calendarId: number | null;
  readonly source: AutomaticSourceKey | null;
  readonly eventId: number | null;
  readonly title: string;
  readonly allDay: boolean;
  readonly startDate: CalendarDate;
  readonly startMinute: number | null;
  readonly endDate: CalendarDate;
  readonly endMinute: number | null;
  readonly recurring: boolean;
  readonly run: RunFigures | null;
  readonly plan: OccurrenceStanding | null;
}

export function lastOccupiedDate(occurrence: Occurrence): CalendarDate {
  const endsAtMidnight =
    !occurrence.allDay &&
    occurrence.endMinute === 0 &&
    compareCalendarDates(occurrence.endDate, occurrence.startDate) > 0;
  return endsAtMidnight ? previousDay(occurrence.endDate) : occurrence.endDate;
}

export function occupiesRange(
  occurrence: Occurrence,
  from: CalendarDate,
  to: CalendarDate,
): boolean {
  return (
    compareCalendarDates(occurrence.startDate, to) <= 0 &&
    compareCalendarDates(lastOccupiedDate(occurrence), from) >= 0
  );
}

function allDayRank(occurrence: Occurrence): number {
  return occurrence.allDay ? 0 : 1;
}

export function compareOccurrences(
  left: Occurrence,
  right: Occurrence,
): number {
  return (
    compareCalendarDates(left.startDate, right.startDate) ||
    allDayRank(left) - allDayRank(right) ||
    (left.startMinute ?? 0) - (right.startMinute ?? 0) ||
    left.title.localeCompare(right.title, "en") ||
    left.key.localeCompare(right.key, "en")
  );
}

export function occurrencesWithin(
  occurrences: readonly Occurrence[],
  from: CalendarDate,
  to: CalendarDate,
): readonly Occurrence[] {
  return occurrences
    .filter((occurrence) => occupiesRange(occurrence, from, to))
    .sort(compareOccurrences);
}

export function occurrenceKey(prefix: string, date: CalendarDate): string {
  return `${prefix}@${formatCalendarDate(date)}`;
}
