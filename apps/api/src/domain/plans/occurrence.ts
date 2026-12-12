import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
  nextDay,
} from "../calendar/calendar-date.js";
import { type GoalPeriod, type GoalUnit, TIMES_UNIT } from "./plan-rhythm.js";

export const OCCURRENCE_STATES = [
  "planned",
  "done",
  "declined",
  "postponed",
  "missed",
] as const;

export type OccurrenceState = (typeof OCCURRENCE_STATES)[number];

export const SETTLED_STATES = ["done", "declined", "missed"] as const;

export type SettledState = (typeof SETTLED_STATES)[number];

export const RESOLVERS = ["manual", "automatic"] as const;

export type Resolver = (typeof RESOLVERS)[number];

export interface GoalTarget {
  readonly period: GoalPeriod;
  readonly unit: GoalUnit;
  readonly amount: number;
}

export interface OccurrenceSnapshot {
  readonly title: string;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly targetKm: number | null;
  readonly goal: GoalTarget | null;
}

export interface PlanOccurrence {
  readonly planId: number;
  readonly dueOn: CalendarDate;
  readonly plannedOn: CalendarDate;
  readonly windowStart: CalendarDate;
  readonly windowEnd: CalendarDate;
  readonly state: OccurrenceState;
  readonly doneOn: CalendarDate | null;
  readonly declinedOn: CalendarDate | null;
  readonly resolvedBy: Resolver | null;
  readonly snapshot: OccurrenceSnapshot;
  readonly amount: number | null;
  readonly stored: boolean;
}

export interface SettledOccurrence extends PlanOccurrence {
  readonly state: SettledState;
  readonly settledOn: CalendarDate;
}

export function isSettledState(state: OccurrenceState): state is SettledState {
  return SETTLED_STATES.some((settled) => settled === state);
}

export function isOpen(occurrence: PlanOccurrence): boolean {
  return !isSettledState(occurrence.state);
}

export function isOneTimeOfAPeriod(
  occurrence: Pick<PlanOccurrence, "snapshot">,
): boolean {
  return occurrence.snapshot.goal?.unit === TIMES_UNIT;
}

export function isPeriodResult(
  occurrence: Pick<PlanOccurrence, "snapshot">,
): boolean {
  return occurrence.snapshot.goal !== null && !isOneTimeOfAPeriod(occurrence);
}

export function hasItsOwnDay(
  occurrence: Pick<PlanOccurrence, "snapshot">,
): boolean {
  return occurrence.snapshot.goal === null;
}

export function wasPostponed(occurrence: PlanOccurrence): boolean {
  return (
    hasItsOwnDay(occurrence) &&
    !calendarDatesEqual(occurrence.plannedOn, occurrence.dueOn)
  );
}

export function settledOn(occurrence: PlanOccurrence): CalendarDate | null {
  switch (occurrence.state) {
    case "done":
      return occurrence.doneOn ?? occurrence.plannedOn;
    case "declined":
      return isOneTimeOfAPeriod(occurrence)
        ? (occurrence.declinedOn ?? occurrence.plannedOn)
        : occurrence.plannedOn;
    case "missed":
      return nextDay(occurrence.windowEnd);
    case "planned":
    case "postponed":
      return null;
  }
}

export function settledOccurrences(
  occurrences: readonly PlanOccurrence[],
): readonly SettledOccurrence[] {
  return occurrences.flatMap((occurrence) => {
    const date = settledOn(occurrence);
    return date === null || !isSettledState(occurrence.state)
      ? []
      : [{ ...occurrence, state: occurrence.state, settledOn: date }];
  });
}

export function byDueDate(left: PlanOccurrence, right: PlanOccurrence): number {
  return (
    compareCalendarDates(left.dueOn, right.dueOn) || left.planId - right.planId
  );
}

export function byPlannedDate(
  left: PlanOccurrence,
  right: PlanOccurrence,
): number {
  return (
    compareCalendarDates(left.plannedOn, right.plannedOn) ||
    byDueDate(left, right)
  );
}

export function occurrenceDueOn(
  occurrences: readonly PlanOccurrence[],
  dueOn: CalendarDate,
): PlanOccurrence | null {
  return (
    occurrences.find((occurrence) =>
      calendarDatesEqual(occurrence.dueOn, dueOn),
    ) ?? null
  );
}
