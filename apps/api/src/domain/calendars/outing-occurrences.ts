import {
  type CalendarDate,
  formatCalendarDate,
  nextDay,
} from "../calendar/calendar-date.js";
import { MINUTES_PER_DAY, fallsOnNextDay } from "../calendar/time-of-day.js";
import type { DayLog } from "../day/day-log.js";
import type { Outing } from "../day/outing.js";
import type { Occurrence } from "./occurrence.js";

interface OutingTiming {
  readonly allDay: boolean;
  readonly startMinute: number | null;
  readonly endDate: CalendarDate;
  readonly endMinute: number | null;
}

function outingTiming(date: CalendarDate, outing: Outing): OutingTiming {
  const { startMinute, endMinute } = outing;
  if (startMinute === null) {
    return { allDay: true, startMinute: null, endDate: date, endMinute: null };
  }
  if (endMinute === null) {
    return { allDay: false, startMinute, endDate: date, endMinute: null };
  }
  return fallsOnNextDay(endMinute)
    ? {
        allDay: false,
        startMinute,
        endDate: nextDay(date),
        endMinute: endMinute - MINUTES_PER_DAY,
      }
    : { allDay: false, startMinute, endDate: date, endMinute };
}

export function outingOccurrences(day: DayLog): readonly Occurrence[] {
  return day.outings.map((outing, position) => ({
    key: `outing-${formatCalendarDate(day.date)}-${String(position)}`,
    kind: "outing",
    calendarId: null,
    source: "outings",
    eventId: null,
    title: outing.description,
    startDate: day.date,
    ...outingTiming(day.date, outing),
    recurring: false,
    run: null,
  }));
}
