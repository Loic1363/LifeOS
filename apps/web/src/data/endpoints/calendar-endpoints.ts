import {
  calendarEventSchema,
  calendarSchema,
  calendarsResponseSchema,
  dayMarksResponseSchema,
  occurrencesResponseSchema,
  type Calendar,
  type CalendarEvent,
  type CalendarEventInput,
  type CalendarInput,
  type CalendarsResponse,
  type DayMarksResponse,
  type OccurrencesResponse,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";
import type { DayRange } from "./endpoints";

export function fetchCalendars(): Promise<CalendarsResponse> {
  return requestJson(calendarsResponseSchema, "/calendar/calendars");
}

export function postCalendar(input: CalendarInput): Promise<Calendar> {
  return requestJson(
    calendarSchema,
    "/calendar/calendars",
    jsonBody("POST", input),
  );
}

export function putCalendar(
  id: number,
  input: CalendarInput,
): Promise<Calendar> {
  return requestJson(
    calendarSchema,
    `/calendar/calendars/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteCalendar(id: number): Promise<void> {
  return requestNothing(`/calendar/calendars/${String(id)}`, DELETE_REQUEST);
}

export function fetchOccurrences(
  range: DayRange,
): Promise<OccurrencesResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(
    occurrencesResponseSchema,
    `/calendar/occurrences?${query.toString()}`,
  );
}

export function fetchDayMarks(range: DayRange): Promise<DayMarksResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(
    dayMarksResponseSchema,
    `/calendar/day-marks?${query.toString()}`,
  );
}

export function fetchCalendarEvent(id: number): Promise<CalendarEvent> {
  return requestJson(calendarEventSchema, `/calendar/events/${String(id)}`);
}

export function postCalendarEvent(
  input: CalendarEventInput,
): Promise<CalendarEvent> {
  return requestJson(
    calendarEventSchema,
    "/calendar/events",
    jsonBody("POST", input),
  );
}

export function putCalendarEvent(
  id: number,
  input: CalendarEventInput,
): Promise<CalendarEvent> {
  return requestJson(
    calendarEventSchema,
    `/calendar/events/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteCalendarEvent(id: number): Promise<void> {
  return requestNothing(`/calendar/events/${String(id)}`, DELETE_REQUEST);
}
