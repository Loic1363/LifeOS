import type { CalendarDate } from "../calendar/calendar-date.js";

export interface SeriesPoint {
  readonly date: CalendarDate;
  readonly value: number;
  readonly shown: number;
  readonly inProgress: boolean;
}

export type Series = readonly SeriesPoint[];

export function settledPoint(date: CalendarDate, value: number): SeriesPoint {
  return { date, value, shown: value, inProgress: false };
}

export function settledPoints(series: Series): Series {
  return series.filter((point) => !point.inProgress);
}

export function pointInProgress(series: Series): SeriesPoint | null {
  const last = series.at(-1);
  return last?.inProgress === true ? last : null;
}

export function averageOf(values: readonly number[]): number | null {
  return values.length === 0
    ? null
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function latestValues(series: Series, count: number): readonly number[] {
  return series
    .slice(Math.max(0, series.length - count))
    .map((point) => point.value);
}
