import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../../domain/calendar/iso-week.js";
import type { EventDraft } from "../../domain/calendars/event.js";
import type {
  RecurrenceDraft,
  RecurrenceFrequency,
} from "../../domain/calendars/recurrence.js";
import {
  type CalendarDetails,
  DEFAULT_CALENDAR,
} from "../../domain/calendars/user-calendar.js";

export type DemoEvent = Omit<EventDraft, "calendarId">;

export interface DemoCalendar {
  readonly details: CalendarDetails;
  readonly events: readonly DemoEvent[];
}

export const DEMO_SERIES_WEEKS_BACK = 8;
export const DEMO_BIRTH_YEAR = 1990;
export const DEMO_LEAP_BIRTHDAY = unsafeCalendarDate(1988, 2, 29);
export const DEMO_DAY_OFF = "Day off";

const MONDAY = 0;
const TUESDAY = 1;
const WEDNESDAY = 2;
const THURSDAY = 3;
const FRIDAY = 4;
const SUNDAY = 6;
const LAST_DAY_OF_JANUARY = 31;

function every(
  interval: number,
  frequency: RecurrenceFrequency,
): RecurrenceDraft {
  return { frequency, interval, until: null };
}

function timed(
  title: string,
  date: CalendarDate,
  startTime: string,
  endTime: string,
  recurrence: RecurrenceDraft | null = null,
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
    recurrence,
  };
}

function allDay(
  title: string,
  from: CalendarDate,
  to: CalendarDate,
  recurrence: RecurrenceDraft | null = null,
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
    recurrence,
  };
}

function personalEvents(week: CalendarDate): readonly DemoEvent[] {
  const seriesStart = addDays(week, -DEMO_SERIES_WEEKS_BACK * DAYS_PER_WEEK);
  const thursday = addDays(week, THURSDAY);
  const birthday = unsafeCalendarDate(
    DEMO_BIRTH_YEAR,
    thursday.month,
    thursday.day,
  );
  return [
    allDay("Tom's birthday", birthday, birthday, every(1, "yearly")),
    allDay(
      "Anne's birthday",
      DEMO_LEAP_BIRTHDAY,
      DEMO_LEAP_BIRTHDAY,
      every(1, "yearly"),
    ),
    allDay(
      "Weekend in the Ardennes",
      addDays(week, FRIDAY),
      addDays(week, SUNDAY),
    ),
    allDay(
      DEMO_DAY_OFF,
      addDays(week, FRIDAY - DAYS_PER_WEEK),
      addDays(week, FRIDAY - DAYS_PER_WEEK),
      null,
      true,
    ),
    timed("Dentist", addDays(week, TUESDAY), "08:30", "09:15"),
    timed(
      "Gym",
      addDays(seriesStart, TUESDAY),
      "18:00",
      "19:00",
      every(1, "weekly"),
    ),
    timed(
      "Gym",
      addDays(seriesStart, THURSDAY),
      "18:00",
      "19:00",
      every(1, "weekly"),
    ),
    timed(
      "Yoga",
      addDays(seriesStart, WEDNESDAY),
      "07:00",
      "08:00",
      every(1, "weekly"),
    ),
    timed(
      "Dinner at Mum's",
      addDays(seriesStart, SUNDAY),
      "19:00",
      "21:30",
      every(2, "weekly"),
    ),
  ];
}

function professionalEvents(week: CalendarDate): readonly DemoEvent[] {
  const seriesStart = addDays(week, -DEMO_SERIES_WEEKS_BACK * DAYS_PER_WEEK);
  const thursday = addDays(week, THURSDAY);
  return [
    timed(
      "Team meeting",
      addDays(seriesStart, MONDAY),
      "10:00",
      "11:00",
      every(1, "weekly"),
    ),
    timed("Workshop", addDays(week, MONDAY), "13:00", "17:00"),
    timed("Lunch with a client", addDays(week, TUESDAY), "12:00", "13:30"),
    timed("Site visit", thursday, "13:00", "15:00"),
    timed("Supplier call", thursday, "14:00", "14:30"),
    timed("Budget review", thursday, "14:00", "15:30"),
    timed(
      "Project review",
      addDays(seriesStart, FRIDAY),
      "14:00",
      "15:30",
      every(2, "weekly"),
    ),
    timed(
      "Monthly report",
      unsafeCalendarDate(week.year - 1, 1, LAST_DAY_OF_JANUARY),
      "09:00",
      "10:00",
      every(1, "monthly"),
    ),
  ];
}

export function generateDemoCalendar(today: CalendarDate): DemoCalendar {
  const week = isoWeekStart(isoWeekOf(today));
  return {
    details: DEFAULT_CALENDAR,
    events: [...personalEvents(week), ...professionalEvents(week)],
  };
}
