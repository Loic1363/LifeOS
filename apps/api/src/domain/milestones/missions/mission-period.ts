import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  formatCalendarDate,
} from "../../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  formatIsoWeek,
  isoWeekOf,
  isoWeekStart,
} from "../../calendar/iso-week.js";
import type { MissionPeriod } from "./mission.js";

export const GRACE_DAYS = 1;

export interface DateWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

const PERIOD_DAYS: Readonly<Record<MissionPeriod, number>> = {
  day: 1,
  week: DAYS_PER_WEEK,
};

const WEEK_KEY = /^\d{4}-W\d{2}$/;

export function periodStartOf(
  period: MissionPeriod,
  date: CalendarDate,
): CalendarDate {
  return period === "day" ? date : isoWeekStart(isoWeekOf(date));
}

export function periodEndOf(
  period: MissionPeriod,
  periodStart: CalendarDate,
): CalendarDate {
  return addDays(periodStart, PERIOD_DAYS[period] - 1);
}

export function previousPeriodStart(
  period: MissionPeriod,
  periodStart: CalendarDate,
): CalendarDate {
  return addDays(periodStart, -PERIOD_DAYS[period]);
}

export function periodKeyOf(
  period: MissionPeriod,
  periodStart: CalendarDate,
): string {
  return period === "day"
    ? formatCalendarDate(periodStart)
    : formatIsoWeek(isoWeekOf(periodStart));
}

export function periodOfKey(periodKey: string): MissionPeriod {
  return WEEK_KEY.test(periodKey) ? "week" : "day";
}

export function isWithin(date: CalendarDate, window: DateWindow): boolean {
  return (
    compareCalendarDates(date, window.from) >= 0 &&
    compareCalendarDates(date, window.to) <= 0
  );
}

export function lastEvaluableDay(
  period: MissionPeriod,
  periodStart: CalendarDate,
): CalendarDate {
  return addDays(periodEndOf(period, periodStart), GRACE_DAYS);
}

export function hasStarted(
  period: MissionPeriod,
  periodStart: CalendarDate,
  missionsStart: CalendarDate,
): boolean {
  return (
    compareCalendarDates(periodEndOf(period, periodStart), missionsStart) >= 0
  );
}

export function evaluablePeriodStarts(
  period: MissionPeriod,
  today: CalendarDate,
  missionsStart: CalendarDate,
): readonly CalendarDate[] {
  const current = periodStartOf(period, today);
  return [previousPeriodStart(period, current), current].filter(
    (periodStart) =>
      hasStarted(period, periodStart, missionsStart) &&
      compareCalendarDates(today, lastEvaluableDay(period, periodStart)) <= 0,
  );
}

export function evaluationWindow(
  period: MissionPeriod,
  periodStart: CalendarDate,
  missionsStart: CalendarDate,
): DateWindow {
  return {
    from:
      compareCalendarDates(periodStart, missionsStart) < 0
        ? missionsStart
        : periodStart,
    to: periodEndOf(period, periodStart),
  };
}
