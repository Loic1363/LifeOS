import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../src/domain/calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../src/domain/calendar/iso-week.js";
import type { Series, SeriesPoint } from "../src/domain/insights/series.js";

export const MONDAY_16_NOVEMBER = unsafeCalendarDate(2026, 11, 16);
export const SUNDAY_15_NOVEMBER = unsafeCalendarDate(2026, 11, 15);

export type SeriesValue = number | null;

function pointsEvery(
  step: number,
  values: readonly SeriesValue[],
  endingOn: CalendarDate,
): SeriesPoint[] {
  return values.flatMap((value, index) =>
    value === null
      ? []
      : [
          {
            date: addDays(endingOn, (index - values.length + 1) * step),
            value,
            shown: value,
            inProgress: false,
          },
        ],
  );
}

export function dailySeries(
  values: readonly SeriesValue[],
  endingOn: CalendarDate = MONDAY_16_NOVEMBER,
): Series {
  return pointsEvery(1, values, endingOn);
}

export function weeklySeries(
  values: readonly SeriesValue[],
  lastMonday: CalendarDate = MONDAY_16_NOVEMBER,
): Series {
  return pointsEvery(DAYS_PER_WEEK, values, lastMonday);
}

export function withLastInProgress(series: Series): Series {
  return series.map((point, index) =>
    index === series.length - 1 ? { ...point, inProgress: true } : point,
  );
}

export function repeated(value: number, count: number): readonly number[] {
  return Array.from({ length: count }, () => value);
}

export function fullWeeks(means: readonly number[]): readonly number[] {
  return means.flatMap((mean) => repeated(mean, DAYS_PER_WEEK));
}
