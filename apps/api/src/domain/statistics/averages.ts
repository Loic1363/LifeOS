import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import { averageOf } from "../insights/series.js";
import { type DailyValues, presentValues } from "./daily-values.js";
import { type StatisticsPeriod, weekdayAt } from "./statistics-period.js";
import {
  AVERAGE_WINDOW_DAYS,
  AVERAGE_WINDOW_MINIMUM_DAYS,
  WEEKDAY_MINIMUM_DAYS,
} from "./statistics-thresholds.js";

export interface WeekdayAverage {
  readonly average: number | null;
  readonly days: number;
}

export function weekAverages(values: DailyValues): DailyValues {
  return values.map((_, index) => {
    const window = presentValues(
      values.slice(Math.max(0, index + 1 - AVERAGE_WINDOW_DAYS), index + 1),
    );
    return window.length < AVERAGE_WINDOW_MINIMUM_DAYS
      ? null
      : averageOf(window);
  });
}

export function weekdayAverages(
  period: StatisticsPeriod,
  values: DailyValues,
): readonly WeekdayAverage[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, position) => {
    const ofWeekday = presentValues(
      values.filter((__, index) => weekdayAt(period, index) === position + 1),
    );
    return {
      average:
        ofWeekday.length < WEEKDAY_MINIMUM_DAYS ? null : averageOf(ofWeekday),
      days: ofWeekday.length,
    };
  });
}

export function spreadOf(values: readonly number[], average: number): number {
  const squares = values.reduce(
    (total, value) => total + (value - average) ** 2,
    0,
  );
  return Math.sqrt(squares / Math.max(1, values.length - 1));
}
