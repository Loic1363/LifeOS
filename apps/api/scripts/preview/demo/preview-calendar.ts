import type {
  DemoCalendar,
  DemoEvent,
} from "../../../src/application/demo/demo-calendar.ts";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import { DEFAULT_CALENDAR } from "../../../src/domain/calendars/user-calendar.ts";

export const PREVIEW_BIRTH_YEAR = 1991;
export const PREVIEW_BIRTHDAY_IN_DAYS = 5;
export const PREVIEW_TRIP = "Weekend in Ghent";
export const PREVIEW_BIRTHDAY = "Lea's birthday";
export const PREVIEW_DAY_OFF = "Day off";
export const PREVIEW_DAY_OFF_DAYS_AGO = 12;

function timed(
  title: string,
  date: CalendarDate,
  startTime: string,
  endTime: string,
): DemoEvent {
  const day = formatCalendarDate(date);
  return {
    title,
    notes: null,
    allDay: false,
    dayOff: false,
    startDate: day,
    startTime,
    endDate: day,
    endTime,
    recurrence: null,
  };
}

function allDay(
  title: string,
  from: CalendarDate,
  to: CalendarDate,
  yearly = false,
  dayOff = false,
): DemoEvent {
  return {
    title,
    notes: null,
    allDay: true,
    dayOff,
    startDate: formatCalendarDate(from),
    startTime: null,
    endDate: formatCalendarDate(to),
    endTime: null,
    recurrence: yearly
      ? { frequency: "yearly", interval: 1, until: null }
      : null,
  };
}

function birthdayOn(date: CalendarDate): CalendarDate {
  return unsafeCalendarDate(PREVIEW_BIRTH_YEAR, date.month, date.day);
}

export function generatePreviewCalendar(today: CalendarDate): DemoCalendar {
  const inDays = (days: number): CalendarDate => addDays(today, days);
  const birthday = birthdayOn(inDays(PREVIEW_BIRTHDAY_IN_DAYS));
  return {
    details: DEFAULT_CALENDAR,
    events: [
      allDay("Parents visiting", inDays(-24), inDays(-23)),
      timed("Team lunch", inDays(-16), "12:30", "13:30"),
      allDay(
        PREVIEW_DAY_OFF,
        inDays(-PREVIEW_DAY_OFF_DAYS_AGO),
        inDays(-PREVIEW_DAY_OFF_DAYS_AGO),
        false,
        true,
      ),
      timed("Dentist", inDays(-9), "14:30", "15:15"),
      timed("Dinner with Nora", inDays(-3), "19:30", "22:00"),
      timed("Car inspection", inDays(2), "09:00", "10:00"),
      allDay(PREVIEW_BIRTHDAY, birthday, birthday, true),
      allDay(PREVIEW_TRIP, inDays(9), inDays(10)),
      timed("Haircut", inDays(12), "17:00", "17:30"),
      timed("Concert", inDays(17), "20:00", "23:00"),
    ],
  };
}
