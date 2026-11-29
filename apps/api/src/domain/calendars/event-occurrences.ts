import {
  type CalendarDate,
  addDays,
  daysBetween,
} from "../calendar/calendar-date.js";
import type { CalendarEvent } from "./event.js";
import { type Occurrence, occurrenceKey } from "./occurrence.js";
import { recurrenceDatesBetween } from "./recurrence.js";

function occurrenceStartingOn(
  event: CalendarEvent,
  startDate: CalendarDate,
  spanDays: number,
): Occurrence {
  return {
    key: occurrenceKey(`event-${String(event.id)}`, startDate),
    kind: "event",
    calendarId: event.calendarId,
    source: null,
    eventId: event.id,
    title: event.title,
    allDay: event.allDay,
    startDate,
    startMinute: event.startMinute,
    endDate: addDays(startDate, spanDays),
    endMinute: event.endMinute,
    recurring: event.recurrence !== null,
    run: null,
    plan: null,
  };
}

export function eventOccurrences(
  event: CalendarEvent,
  from: CalendarDate,
  to: CalendarDate,
): readonly Occurrence[] {
  const spanDays = daysBetween(event.startDate, event.endDate);
  return recurrenceDatesBetween(
    event.startDate,
    event.recurrence,
    addDays(from, -spanDays),
    to,
  ).map((startDate) => occurrenceStartingOn(event, startDate, spanDays));
}
