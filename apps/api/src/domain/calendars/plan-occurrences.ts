import type { OccurrenceStanding } from "../plans/occurrence-actions.js";
import type { PlanOccurrence } from "../plans/occurrence.js";
import { shownOn } from "../plans/plan-day.js";
import { type Occurrence, occurrenceKey } from "./occurrence.js";

export function planOccurrenceKey(occurrence: PlanOccurrence): string {
  return occurrenceKey(`plan-${String(occurrence.planId)}`, occurrence.dueOn);
}

export function planCalendarOccurrence(
  standing: OccurrenceStanding,
): Occurrence {
  const { occurrence } = standing;
  const date = shownOn(occurrence);
  const { startMinute, endMinute, title } = occurrence.snapshot;
  return {
    key: planOccurrenceKey(occurrence),
    kind: "plan",
    calendarId: null,
    source: "plans",
    eventId: null,
    title,
    allDay: startMinute === null,
    startDate: date,
    startMinute,
    endDate: date,
    endMinute: startMinute === null ? null : endMinute,
    recurring: false,
    run: null,
    plan: standing,
  };
}
