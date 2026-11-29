import {
  type CalendarDate,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import {
  calendarMomentOf,
  logDayShiftMinutes,
} from "../calendar/log-day-time.js";
import type { DayLog } from "../day/day-log.js";
import type { Outing } from "../day/outing.js";
import type { Occurrence } from "./occurrence.js";

interface OutingTiming {
  readonly allDay: boolean;
  readonly startDate: CalendarDate;
  readonly startMinute: number | null;
  readonly endDate: CalendarDate;
  readonly endMinute: number | null;
}

function outingTiming(logDay: CalendarDate, outing: Outing): OutingTiming {
  const { startMinute, endMinute } = outing;
  if (startMinute === null) {
    return {
      allDay: true,
      startDate: logDay,
      startMinute: null,
      endDate: logDay,
      endMinute: null,
    };
  }
  const shift = logDayShiftMinutes(startMinute);
  const start = calendarMomentOf(logDay, startMinute + shift);
  if (endMinute === null) {
    return {
      allDay: false,
      startDate: start.date,
      startMinute: start.minute,
      endDate: start.date,
      endMinute: null,
    };
  }
  const end = calendarMomentOf(logDay, endMinute + shift);
  return {
    allDay: false,
    startDate: start.date,
    startMinute: start.minute,
    endDate: end.date,
    endMinute: end.minute,
  };
}

export function outingOccurrences(day: DayLog): readonly Occurrence[] {
  return day.outings.map((outing, position) => ({
    key: `outing-${formatCalendarDate(day.date)}-${String(position)}`,
    kind: "outing",
    calendarId: null,
    source: "outings",
    eventId: null,
    title: outing.description,
    ...outingTiming(day.date, outing),
    recurring: false,
    run: null,
    plan: null,
  }));
}
