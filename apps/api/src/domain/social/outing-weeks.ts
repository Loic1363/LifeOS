import {
  type CalendarDate,
  addDays,
  calendarDatesEqual,
  compareCalendarDates,
  toDayNumber,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  isoWeekOf,
  isoWeekStart,
  isoWeekday,
} from "../calendar/iso-week.js";
import {
  type DatePeriod,
  type SocialOuting,
  laterDate,
  outingsIn,
} from "./social-outing.js";

export const COMPLETED_WEEKS_READ = 12;

export interface SocialWeek {
  readonly week: IsoWeek;
  readonly monday: CalendarDate;
  readonly count: number;
  readonly current: boolean;
}

export interface WeeklyAverage {
  readonly average: number | null;
  readonly weeks: number;
}

export interface WeeksAtGoal {
  readonly atGoal: number;
  readonly weeks: number;
}

export interface BusiestWeekday {
  readonly weekday: number;
  readonly outings: number;
  readonly share: number;
}

function mondayOf(date: CalendarDate): CalendarDate {
  return isoWeekStart(isoWeekOf(date));
}

export function outingWeeks(
  outings: readonly SocialOuting[],
  first: CalendarDate | null,
  date: CalendarDate,
): readonly SocialWeek[] {
  const currentMonday = mondayOf(date);
  const firstMonday =
    first === null || compareCalendarDates(first, date) > 0
      ? currentMonday
      : mondayOf(first);
  const counts = new Map<number, number>();
  for (const outing of outings) {
    if (compareCalendarDates(outing.date, date) > 0) {
      continue;
    }
    const key = toDayNumber(mondayOf(outing.date));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const weeks: SocialWeek[] = [];
  for (
    let monday = firstMonday;
    compareCalendarDates(monday, currentMonday) <= 0;
    monday = addDays(monday, DAYS_PER_WEEK)
  ) {
    weeks.push({
      week: isoWeekOf(monday),
      monday,
      count: counts.get(toDayNumber(monday)) ?? 0,
      current: calendarDatesEqual(monday, currentMonday),
    });
  }
  return weeks;
}

export function completedWeeks(
  weeks: readonly SocialWeek[],
  most: number = COMPLETED_WEEKS_READ,
): readonly SocialWeek[] {
  return weeks.filter((week) => !week.current).slice(-most);
}

export function weeksAtGoalInARow(
  weeks: readonly SocialWeek[],
  goal: number,
): number {
  let run = 0;
  for (let index = weeks.length - 1; index >= 0; index -= 1) {
    const week = weeks[index];
    if (week === undefined) {
      break;
    }
    if (week.count >= goal) {
      run += 1;
    } else if (!week.current) {
      break;
    }
  }
  return run;
}

export function averagePerWeek(weeks: readonly SocialWeek[]): WeeklyAverage {
  const read = completedWeeks(weeks);
  if (read.length === 0) {
    return { average: null, weeks: 0 };
  }
  const total = read.reduce((sum, week) => sum + week.count, 0);
  return { average: total / read.length, weeks: read.length };
}

export function weeksAtGoal(
  weeks: readonly SocialWeek[],
  goal: number,
): WeeksAtGoal {
  const read = completedWeeks(weeks);
  return {
    atGoal: read.filter((week) => week.count >= goal).length,
    weeks: read.length,
  };
}

export function completedWeeksPeriod(
  date: CalendarDate,
  first: CalendarDate | null,
  most: number = COMPLETED_WEEKS_READ,
): DatePeriod | null {
  const currentMonday = mondayOf(date);
  const to = addDays(currentMonday, -1);
  const earliest = addDays(currentMonday, -most * DAYS_PER_WEEK);
  const from = first === null ? earliest : laterDate(earliest, mondayOf(first));
  return compareCalendarDates(from, to) > 0 ? null : { from, to };
}

export function weekdayCounts(
  outings: readonly SocialOuting[],
  period: DatePeriod | null,
): readonly number[] {
  const counts = Array.from({ length: DAYS_PER_WEEK }, () => 0);
  if (period === null) {
    return counts;
  }
  for (const outing of outingsIn(outings, period)) {
    const index = isoWeekday(outing.date) - 1;
    counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts;
}

export function busiestWeekday(
  counts: readonly number[],
): BusiestWeekday | null {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return null;
  }
  let best = 0;
  counts.forEach((count, index) => {
    if (count > (counts[best] ?? 0)) {
      best = index;
    }
  });
  const outings = counts[best] ?? 0;
  return { weekday: best + 1, outings, share: outings / total };
}
