import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type Occurrence, occurrenceKey } from "./occurrence.js";

export interface Holiday {
  readonly key: string;
  readonly name: string;
  readonly date: CalendarDate;
}

const EASTER_MONDAY_OFFSET_DAYS = 1;
const ASCENSION_OFFSET_DAYS = 39;
const WHIT_MONDAY_OFFSET_DAYS = 50;

export function easterSunday(year: number): CalendarDate {
  const goldenNumber = year % 19;
  const century = Math.floor(year / 100);
  const yearOfCentury = year % 100;
  const leapCenturies = Math.floor(century / 4);
  const centuryRemainder = century % 4;
  const moonCorrection = Math.floor((century + 8) / 25);
  const epactCorrection = Math.floor((century - moonCorrection + 1) / 3);
  const epact =
    (19 * goldenNumber + century - leapCenturies - epactCorrection + 15) % 30;
  const leapYears = Math.floor(yearOfCentury / 4);
  const yearRemainder = yearOfCentury % 4;
  const weekdayShift =
    (32 + 2 * centuryRemainder + 2 * leapYears - epact - yearRemainder) % 7;
  const lunarCorrection = Math.floor(
    (goldenNumber + 11 * epact + 22 * weekdayShift) / 451,
  );
  const marchBased = epact + weekdayShift - 7 * lunarCorrection + 114;
  return unsafeCalendarDate(
    year,
    Math.floor(marchBased / 31),
    (marchBased % 31) + 1,
  );
}

export function belgianHolidays(year: number): readonly Holiday[] {
  const easter = easterSunday(year);
  const fixed = (month: number, day: number): CalendarDate =>
    unsafeCalendarDate(year, month, day);
  const holidays: Holiday[] = [
    { key: "new-years-day", name: "New Year's Day", date: fixed(1, 1) },
    {
      key: "easter-monday",
      name: "Easter Monday",
      date: addDays(easter, EASTER_MONDAY_OFFSET_DAYS),
    },
    { key: "labour-day", name: "Labour Day", date: fixed(5, 1) },
    {
      key: "ascension-day",
      name: "Ascension Day",
      date: addDays(easter, ASCENSION_OFFSET_DAYS),
    },
    {
      key: "whit-monday",
      name: "Whit Monday",
      date: addDays(easter, WHIT_MONDAY_OFFSET_DAYS),
    },
    { key: "national-day", name: "National Day", date: fixed(7, 21) },
    { key: "assumption", name: "Assumption", date: fixed(8, 15) },
    { key: "all-saints-day", name: "All Saints' Day", date: fixed(11, 1) },
    { key: "armistice-day", name: "Armistice Day", date: fixed(11, 11) },
    { key: "christmas-day", name: "Christmas Day", date: fixed(12, 25) },
  ];
  return holidays.sort((left, right) =>
    compareCalendarDates(left.date, right.date),
  );
}

export function belgianHolidaysBetween(
  from: CalendarDate,
  to: CalendarDate,
): readonly Holiday[] {
  const holidays: Holiday[] = [];
  for (let year = from.year; year <= to.year; year += 1) {
    holidays.push(
      ...belgianHolidays(year).filter(
        (holiday) =>
          compareCalendarDates(holiday.date, from) >= 0 &&
          compareCalendarDates(holiday.date, to) <= 0,
      ),
    );
  }
  return holidays;
}

export function holidayOccurrence(holiday: Holiday): Occurrence {
  return {
    key: occurrenceKey(`holiday-${holiday.key}`, holiday.date),
    kind: "holiday",
    calendarId: null,
    source: "belgianHolidays",
    eventId: null,
    title: holiday.name,
    allDay: true,
    startDate: holiday.date,
    startMinute: null,
    endDate: holiday.date,
    endMinute: null,
    recurring: false,
    run: null,
    plan: null,
  };
}
