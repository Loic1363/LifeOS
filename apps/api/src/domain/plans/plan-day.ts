import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
  nextDay,
} from "../calendar/calendar-date.js";
import {
  type PlanOccurrence,
  byDueDate,
  isSettledState,
} from "./occurrence.js";
import { nextOpenOccurrence } from "./occurrence-actions.js";
import { type Plan, statusOf } from "./plan.js";
import { staysToBeDone } from "./plan-rhythm.js";
import { isBefore } from "./rhythm-dates.js";

export interface PlanTimeline {
  readonly plan: Plan;
  readonly timeline: readonly PlanOccurrence[];
}

export interface DayItem {
  readonly plan: Plan;
  readonly occurrence: PlanOccurrence;
  readonly overdueSince: CalendarDate | null;
}

export function shownOn(occurrence: PlanOccurrence): CalendarDate {
  return occurrence.state === "done" &&
    occurrence.doneOn !== null &&
    occurrence.snapshot.goal === null
    ? occurrence.doneOn
    : occurrence.plannedOn;
}

export function shownInTheDayOn(occurrence: PlanOccurrence): CalendarDate {
  return occurrence.state === "declined" && occurrence.declinedOn !== null
    ? occurrence.declinedOn
    : shownOn(occurrence);
}

export function overdueSince(
  { plan, timeline }: PlanTimeline,
  today: CalendarDate,
): CalendarDate | null {
  const open = nextOpenOccurrence(timeline);
  if (
    open === null ||
    !staysToBeDone(plan.rhythm) ||
    statusOf(plan) !== "active"
  ) {
    return null;
  }
  if (isBefore(open.dueOn, today) && open.state === "planned") {
    return open.dueOn;
  }
  const lastSettled = [...timeline]
    .sort(byDueDate)
    .filter(
      (occurrence) =>
        isSettledState(occurrence.state) &&
        isBefore(occurrence.dueOn, open.dueOn),
    )
    .at(-1);
  return lastSettled?.state === "missed" && open.state === "planned"
    ? nextDay(lastSettled.windowEnd)
    : null;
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
    left.plan.id - right.plan.id
  );
}

export function dayItems(
  timelines: readonly PlanTimeline[],
  day: CalendarDate,
  today: CalendarDate,
): readonly DayItem[] {
  const onTheDay = timelines.flatMap(({ plan, timeline }) =>
    timeline
      .filter((occurrence) =>
        calendarDatesEqual(shownInTheDayOn(occurrence), day),
      )
      .map((occurrence): DayItem => ({ plan, occurrence, overdueSince: null })),
  );
  const overdue = calendarDatesEqual(day, today)
    ? timelines.flatMap((entry): readonly DayItem[] => {
        const since = overdueSince(entry, today);
        const open = nextOpenOccurrence(entry.timeline);
        return since === null ||
          open === null ||
          calendarDatesEqual(shownOn(open), day)
          ? []
          : [{ plan: entry.plan, occurrence: open, overdueSince: since }];
      })
    : [];
  return [
    ...overdue.sort(
      (left, right) =>
        compareCalendarDates(
          left.overdueSince ?? today,
          right.overdueSince ?? today,
        ) || byTimeThenTitle(left, right),
    ),
    ...onTheDay.sort(byTimeThenTitle),
  ];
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
              occurrence.snapshot.goal === null &&
              compareCalendarDates(occurrence.plannedOn, day) > 0,
          )
          .map((occurrence): DayItem => ({
            plan,
            occurrence,
            overdueSince: null,
          })),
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
