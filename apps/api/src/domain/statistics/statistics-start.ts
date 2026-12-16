import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { RECORDS_EARLIEST_DATE } from "../records/records.js";
import { type Validated, invalidField, valid } from "../validation/issue.js";

export const STATISTICS_EARLIEST_DATE = RECORDS_EARLIEST_DATE;

export interface StatisticsStart {
  readonly chosen: CalendarDate | null;
  readonly firstDay: CalendarDate | null;
  readonly from: CalendarDate;
}

export interface StartSources {
  readonly today: CalendarDate;
  readonly chosen: CalendarDate | null;
  readonly enteredDays: readonly CalendarDate[];
  readonly garminDays: readonly CalendarDate[];
}

const DATE_PATH = ["date"];

function isAfter(date: CalendarDate, other: CalendarDate): boolean {
  return compareCalendarDates(date, other) > 0;
}

function earliestUntil(
  today: CalendarDate,
  days: readonly CalendarDate[],
): CalendarDate | null {
  return days
    .filter((day) => !isAfter(day, today))
    .reduce<CalendarDate | null>(
      (earliest, day) =>
        earliest === null || isAfter(earliest, day) ? day : earliest,
      null,
    );
}

export function statisticsStart({
  today,
  chosen,
  enteredDays,
  garminDays,
}: StartSources): StatisticsStart {
  const firstDay = earliestUntil(today, enteredDays);
  const from = chosen ?? firstDay ?? earliestUntil(today, garminDays) ?? today;
  return { chosen, firstDay, from: isAfter(from, today) ? today : from };
}

export function checkedStart(
  date: CalendarDate,
  today: CalendarDate,
): Validated<CalendarDate> {
  if (isAfter(date, today)) {
    return invalidField(DATE_PATH, "must not be in the future");
  }
  return isAfter(STATISTICS_EARLIEST_DATE, date)
    ? invalidField(DATE_PATH, "must not be before the year 2000")
    : valid(date);
}
