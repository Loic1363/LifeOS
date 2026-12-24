import {
  type Calendar as CalendarResponse,
  type CalendarEvent as CalendarEventResponse,
  type CalendarEventFields,
  type CalendarFields,
  type CalendarsResponse,
  type DayMarksResponse,
  type OccurrencesResponse,
  calendarEventSchema,
  calendarSchema,
  calendarsResponseSchema,
  dayMarksResponseSchema,
  occurrencesResponseSchema,
} from "@lifeos/contracts";
import type { CalendarWithEventCount } from "../../application/calendars/calendar-repository.js";
import type { DayMarkList } from "../../application/calendars/list-day-marks.js";
import type { OccurrenceList } from "../../application/calendars/list-occurrences.js";
import type { CalendarList } from "../../application/calendars/manage-calendars.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { formatMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import type {
  CalendarEvent,
  EventDraft,
} from "../../domain/calendars/event.js";
import type { Occurrence } from "../../domain/calendars/occurrence.js";
import type { CalendarDraft } from "../../domain/calendars/user-calendar.js";
import {
  toOccurrenceResponse,
  toPeriodResponse,
} from "../plans/plans-response.js";
import { optionalQuantityValue } from "../precision/response-precision.js";

function optionalTime(minute: number | null): string | null {
  return minute === null ? null : formatMinuteOfDay(minute);
}

function optionalDate(date: CalendarDate | null): string | null {
  return date === null ? null : formatCalendarDate(date);
}

export function toCalendarDraft(fields: CalendarFields): CalendarDraft {
  return {
    name: fields.name,
    color: fields.color,
    visible: fields.visible,
    sources: fields.sources,
  };
}

export function toEventDraft(fields: CalendarEventFields): EventDraft {
  return {
    calendarId: fields.calendarId,
    title: fields.title,
    notes: fields.notes,
    allDay: fields.allDay,
    dayOff: fields.dayOff,
    startDate: fields.startDate,
    startTime: fields.startTime,
    endDate: fields.endDate,
    endTime: fields.endTime,
    recurrence: fields.recurrence,
  };
}

function calendarFields(calendar: CalendarWithEventCount): unknown {
  return {
    id: calendar.id,
    name: calendar.name,
    color: calendar.color,
    visible: calendar.visible,
    isDefault: calendar.isDefault,
    sources: calendar.sources,
    eventCount: calendar.eventCount,
  };
}

export function toCalendarResponse(
  calendar: CalendarWithEventCount,
): CalendarResponse {
  return calendarSchema.parse(calendarFields(calendar));
}

export function toCalendarsResponse(list: CalendarList): CalendarsResponse {
  return calendarsResponseSchema.parse({
    calendars: list.calendars.map(calendarFields),
    sources: list.sources,
  });
}

export function toEventResponse(event: CalendarEvent): CalendarEventResponse {
  return calendarEventSchema.parse({
    id: event.id,
    calendarId: event.calendarId,
    title: event.title,
    notes: event.notes,
    allDay: event.allDay,
    dayOff: event.dayOff,
    startDate: formatCalendarDate(event.startDate),
    startTime: optionalTime(event.startMinute),
    endDate: formatCalendarDate(event.endDate),
    endTime: optionalTime(event.endMinute),
    recurrence:
      event.recurrence === null
        ? null
        : {
            frequency: event.recurrence.frequency,
            interval: event.recurrence.interval,
            until: optionalDate(event.recurrence.until),
          },
  });
}

function occurrenceFields(occurrence: Occurrence): unknown {
  return {
    key: occurrence.key,
    kind: occurrence.kind,
    calendarId: occurrence.calendarId,
    source: occurrence.source,
    eventId: occurrence.eventId,
    title: occurrence.title,
    allDay: occurrence.allDay,
    startDate: formatCalendarDate(occurrence.startDate),
    startTime: optionalTime(occurrence.startMinute),
    endDate: formatCalendarDate(occurrence.endDate),
    endTime: optionalTime(occurrence.endMinute),
    recurring: occurrence.recurring,
    run:
      occurrence.run === null
        ? null
        : {
            distanceM: optionalQuantityValue(occurrence.run.distanceM),
            durationSeconds: optionalQuantityValue(
              occurrence.run.durationSeconds,
            ),
            paceSecondsPerKm: optionalQuantityValue(
              occurrence.run.paceSecondsPerKm,
            ),
          },
    plan:
      occurrence.plan === null ? null : toOccurrenceResponse(occurrence.plan),
  };
}

export function toOccurrencesResponse(
  list: OccurrenceList,
): OccurrencesResponse {
  return occurrencesResponseSchema.parse({
    from: formatCalendarDate(list.from),
    to: formatCalendarDate(list.to),
    occurrences: list.occurrences.map(occurrenceFields),
    periods: list.periods.map(toPeriodResponse),
  });
}

export function toDayMarksResponse(list: DayMarkList): DayMarksResponse {
  return dayMarksResponseSchema.parse({
    country: list.country,
    from: formatCalendarDate(list.from),
    to: formatCalendarDate(list.to),
    days: list.days.map((day) => ({
      date: formatCalendarDate(day.date),
      publicDays: day.publicDays.map(({ key, kind }) => ({ key, kind })),
      dayOff: day.dayOff,
      outings: day.outings,
      alcoholicDrinks: day.alcoholicDrinks,
    })),
  });
}
