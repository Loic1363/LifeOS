import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysInMonth,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type DatePeriod,
  type SocialOuting,
  inOutingOrder,
  laterDate,
  outingsIn,
} from "./social-outing.js";

export const MATRIX_DAYS = 365;

export interface MonthComparison {
  readonly month: CalendarDate;
  readonly days: number;
  readonly count: number;
  readonly earlierMonth: CalendarDate;
  readonly earlierDays: number;
  readonly earlierCount: number | null;
}

export interface OutingDay {
  readonly date: CalendarDate;
  readonly count: number;
  readonly descriptions: readonly string[];
}

export interface OutingMatrix {
  readonly from: CalendarDate;
  readonly days: readonly OutingDay[];
}

function firstOfMonth(year: number, month: number): CalendarDate {
  return { year, month, day: 1 };
}

function monthBefore(date: CalendarDate): CalendarDate {
  return date.month === 1
    ? firstOfMonth(date.year - 1, 12)
    : firstOfMonth(date.year, date.month - 1);
}

export function monthComparison(
  outings: readonly SocialOuting[],
  date: CalendarDate,
  first: CalendarDate | null,
): MonthComparison {
  const month = firstOfMonth(date.year, date.month);
  const earlierMonth = monthBefore(date);
  const earlierDays = Math.min(
    date.day,
    daysInMonth(earlierMonth.year, earlierMonth.month),
  );
  const earlier: DatePeriod = {
    from: earlierMonth,
    to: addDays(earlierMonth, earlierDays - 1),
  };
  const covered =
    first !== null && compareCalendarDates(first, earlierMonth) <= 0;
  return {
    month,
    days: date.day,
    count: outingsIn(outings, { from: month, to: date }).length,
    earlierMonth,
    earlierDays,
    earlierCount: covered ? outingsIn(outings, earlier).length : null,
  };
}

export function outingMatrix(
  outings: readonly SocialOuting[],
  first: CalendarDate | null,
  date: CalendarDate,
): OutingMatrix {
  const earliest = addDays(date, 1 - MATRIX_DAYS);
  const from =
    first === null || compareCalendarDates(first, date) > 0
      ? date
      : laterDate(earliest, first);
  const byDay = new Map<string, OutingDay>();
  for (const outing of [...outingsIn(outings, { from, to: date })].sort(
    inOutingOrder,
  )) {
    const key = formatCalendarDate(outing.date);
    const known = byDay.get(key);
    byDay.set(key, {
      date: outing.date,
      count: (known?.count ?? 0) + 1,
      descriptions: [...(known?.descriptions ?? []), outing.description],
    });
  }
  return { from, days: [...byDay.values()] };
}
