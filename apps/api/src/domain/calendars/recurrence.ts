import {
  type CalendarDate,
  CALENDAR_DATE_MAX_YEAR,
  addDays,
  compareCalendarDates,
  daysBetween,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import {
  MONTHS_PER_YEAR,
  addMonthsKeepingDay,
  monthIndex,
} from "./month-arithmetic.js";

export const RECURRENCE_FREQUENCIES = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
] as const;

export type RecurrenceFrequency = (typeof RECURRENCE_FREQUENCIES)[number];

export const RECURRENCE_INTERVAL_MIN = 1;
export const RECURRENCE_INTERVAL_MAX = 99;

export interface Recurrence {
  readonly frequency: RecurrenceFrequency;
  readonly interval: number;
  readonly until: CalendarDate | null;
}

export interface RecurrenceDraft {
  readonly frequency: string;
  readonly interval: number;
  readonly until: string | null;
}

const FALLBACK_FREQUENCY: RecurrenceFrequency = "daily";

const STEP_DAYS: Readonly<Partial<Record<RecurrenceFrequency, number>>> = {
  daily: 1,
  weekly: DAYS_PER_WEEK,
};

const STEP_MONTHS: Readonly<Partial<Record<RecurrenceFrequency, number>>> = {
  monthly: 1,
  yearly: MONTHS_PER_YEAR,
};

export function isRecurrenceFrequency(
  value: string,
): value is RecurrenceFrequency {
  return RECURRENCE_FREQUENCIES.some((frequency) => frequency === value);
}

export function createRecurrence(
  draft: RecurrenceDraft,
  startDate: CalendarDate | null,
  path: readonly string[] = [],
): Validated<Recurrence> {
  const collector = new IssueCollector();
  if (!isRecurrenceFrequency(draft.frequency)) {
    collector.add(
      [...path, "frequency"],
      "must be daily, weekly, monthly or yearly",
    );
  }
  if (
    !Number.isInteger(draft.interval) ||
    draft.interval < RECURRENCE_INTERVAL_MIN ||
    draft.interval > RECURRENCE_INTERVAL_MAX
  ) {
    collector.add(
      [...path, "interval"],
      `must be a whole number between ${String(RECURRENCE_INTERVAL_MIN)} and ${String(RECURRENCE_INTERVAL_MAX)}`,
    );
  }
  const until =
    draft.until === null
      ? null
      : collector.take(
          parseCalendarDate(draft.until, [...path, "until"]),
          null,
        );
  if (
    until !== null &&
    startDate !== null &&
    compareCalendarDates(until, startDate) < 0
  ) {
    collector.add([...path, "until"], "must not be before the start date");
  }
  return collector.result(() => ({
    frequency: isRecurrenceFrequency(draft.frequency)
      ? draft.frequency
      : FALLBACK_FREQUENCY,
    interval: draft.interval,
    until,
  }));
}

export function recurrenceDate(
  start: CalendarDate,
  recurrence: Recurrence,
  index: number,
): CalendarDate {
  const stepDays = STEP_DAYS[recurrence.frequency];
  if (stepDays !== undefined) {
    return addDays(start, index * stepDays * recurrence.interval);
  }
  const stepMonths = STEP_MONTHS[recurrence.frequency] ?? MONTHS_PER_YEAR;
  return addMonthsKeepingDay(start, index * stepMonths * recurrence.interval);
}

function firstCandidateIndex(
  start: CalendarDate,
  recurrence: Recurrence,
  from: CalendarDate,
): number {
  const stepDays = STEP_DAYS[recurrence.frequency];
  if (stepDays !== undefined) {
    return Math.max(
      0,
      Math.ceil(daysBetween(start, from) / (stepDays * recurrence.interval)),
    );
  }
  const stepMonths =
    (STEP_MONTHS[recurrence.frequency] ?? MONTHS_PER_YEAR) *
    recurrence.interval;
  return Math.max(
    0,
    Math.floor((monthIndex(from) - monthIndex(start)) / stepMonths) - 1,
  );
}

function earlierOf(
  left: CalendarDate,
  right: CalendarDate | null,
): CalendarDate {
  return right !== null && compareCalendarDates(right, left) < 0 ? right : left;
}

function lastReachableIndex(
  start: CalendarDate,
  recurrence: Recurrence,
): number {
  if (STEP_DAYS[recurrence.frequency] !== undefined) {
    return Number.MAX_SAFE_INTEGER;
  }
  const stepMonths =
    (STEP_MONTHS[recurrence.frequency] ?? MONTHS_PER_YEAR) *
    recurrence.interval;
  const lastMonth =
    CALENDAR_DATE_MAX_YEAR * MONTHS_PER_YEAR + MONTHS_PER_YEAR - 1;
  return Math.floor((lastMonth - monthIndex(start)) / stepMonths);
}

export function recurrenceDatesBetween(
  start: CalendarDate,
  recurrence: Recurrence | null,
  from: CalendarDate,
  to: CalendarDate,
): readonly CalendarDate[] {
  if (recurrence === null) {
    return compareCalendarDates(start, from) >= 0 &&
      compareCalendarDates(start, to) <= 0
      ? [start]
      : [];
  }
  const last = earlierOf(to, recurrence.until);
  const lastIndex = lastReachableIndex(start, recurrence);
  const dates: CalendarDate[] = [];
  for (
    let index = firstCandidateIndex(start, recurrence, from);
    index <= lastIndex;
    index += 1
  ) {
    const date = recurrenceDate(start, recurrence, index);
    if (compareCalendarDates(date, last) > 0) {
      break;
    }
    if (compareCalendarDates(date, from) >= 0) {
      dates.push(date);
    }
  }
  return dates;
}
