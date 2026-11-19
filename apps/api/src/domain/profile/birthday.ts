import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
  isLeapYear,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";

export interface Birthday {
  readonly month: number;
  readonly day: number;
}

const FEBRUARY = 2;
const LEAP_DAY = 29;
const DAY_BEFORE_LEAP_DAY = 28;

export function birthdayOf(birthDate: CalendarDate): Birthday {
  return { month: birthDate.month, day: birthDate.day };
}

export function birthdayIn(year: number, birthday: Birthday): CalendarDate {
  const leapDayIsMissing =
    birthday.month === FEBRUARY &&
    birthday.day === LEAP_DAY &&
    !isLeapYear(year);
  return unsafeCalendarDate(
    year,
    birthday.month,
    leapDayIsMissing ? DAY_BEFORE_LEAP_DAY : birthday.day,
  );
}

export function isBirthday(date: CalendarDate, birthday: Birthday): boolean {
  return calendarDatesEqual(date, birthdayIn(date.year, birthday));
}

export function ageOn(birthDate: CalendarDate, today: CalendarDate): number {
  const birthdayThisYear = birthdayIn(today.year, birthdayOf(birthDate));
  const years = today.year - birthDate.year;
  return compareCalendarDates(today, birthdayThisYear) < 0 ? years - 1 : years;
}
