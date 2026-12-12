import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  type PlanOccurrence,
  hasItsOwnDay,
  isOneTimeOfAPeriod,
  isOpen,
  isPeriodResult,
  isSettledState,
} from "./occurrence.js";
import type { Plan } from "./plan.js";

export interface PlanTimeline {
  readonly plan: Plan;
  readonly timeline: readonly PlanOccurrence[];
}

export interface DayItem {
  readonly plan: Plan;
  readonly occurrence: PlanOccurrence;
}

export function isShownOnADay(occurrence: PlanOccurrence): boolean {
  return (
    hasItsOwnDay(occurrence) ||
    (isOneTimeOfAPeriod(occurrence) && !isOpen(occurrence))
  );
}

function dayOfATime(occurrence: PlanOccurrence): CalendarDate {
  if (occurrence.state === "done" && occurrence.doneOn !== null) {
    return occurrence.doneOn;
  }
  return occurrence.state === "declined" && occurrence.declinedOn !== null
    ? occurrence.declinedOn
    : occurrence.windowEnd;
}

export function shownOn(occurrence: PlanOccurrence): CalendarDate {
  if (isOneTimeOfAPeriod(occurrence)) {
    return dayOfATime(occurrence);
  }
  return occurrence.state === "done" &&
    occurrence.doneOn !== null &&
    !isPeriodResult(occurrence)
    ? occurrence.doneOn
    : occurrence.plannedOn;
}

export function shownInTheDayOn(occurrence: PlanOccurrence): CalendarDate {
  return occurrence.state === "declined" && occurrence.declinedOn !== null
    ? occurrence.declinedOn
    : shownOn(occurrence);
}

function byTimeThenTitle(left: DayItem, right: DayItem): number {
  const lastMinute = Number.MAX_SAFE_INTEGER;
  return (
    (left.occurrence.snapshot.startMinute ?? lastMinute) -
      (right.occurrence.snapshot.startMinute ?? lastMinute) ||
    left.occurrence.snapshot.title.localeCompare(
      right.occurrence.snapshot.title,
      "en",
    ) ||
    left.plan.id - right.plan.id ||
    compareCalendarDates(left.occurrence.dueOn, right.occurrence.dueOn)
  );
}

export function dayItems(
  timelines: readonly PlanTimeline[],
  day: CalendarDate,
): readonly DayItem[] {
  return timelines
    .flatMap(({ plan, timeline }) =>
      timeline
        .filter(
          (occurrence) =>
            isShownOnADay(occurrence) &&
            calendarDatesEqual(shownInTheDayOn(occurrence), day),
        )
        .map((occurrence): DayItem => ({ plan, occurrence })),
    )
    .sort(byTimeThenTitle);
}

export function nextPlannedAfter(
  timelines: readonly PlanTimeline[],
  day: CalendarDate,
): DayItem | null {
  return (
    timelines
      .flatMap(({ plan, timeline }) =>
        timeline
          .filter(
            (occurrence) =>
              !isSettledState(occurrence.state) &&
              hasItsOwnDay(occurrence) &&
              compareCalendarDates(occurrence.plannedOn, day) > 0,
          )
          .map((occurrence): DayItem => ({ plan, occurrence })),
      )
      .sort(
        (left, right) =>
          compareCalendarDates(
            left.occurrence.plannedOn,
            right.occurrence.plannedOn,
          ) || byTimeThenTitle(left, right),
      )[0] ?? null
  );
}
