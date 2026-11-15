import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import { roundTo } from "../numbers/rounding.js";
import type { LoggedWeight } from "./logged-weight.js";

export const TREND_WINDOW_DAYS = 28;
export const TREND_MIN_WEIGHTS = 4;
export const TREND_MIN_SPAN_DAYS = 14;
export const PROJECTION_MAX_WEEKS = 52;

const UNREACHABLE_AFTER_DAYS = 36_525;
const NOISE_DECIMALS = 6;

export interface TrendWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface WeightTrend {
  readonly window: TrendWindow;
  readonly weightCount: number;
  readonly kgPerDay: number;
  readonly fittedLatestKg: number;
}

export interface ProjectionPoint {
  readonly date: CalendarDate;
  readonly weightKg: number;
}

export function trendWindowEndingOn(latestDate: CalendarDate): TrendWindow {
  return { from: addDays(latestDate, 1 - TREND_WINDOW_DAYS), to: latestDate };
}

function latestOf(weights: readonly LoggedWeight[]): LoggedWeight | null {
  return weights.reduce<LoggedWeight | null>(
    (latest, weight) =>
      latest === null || compareCalendarDates(weight.date, latest.date) > 0
        ? weight
        : latest,
    null,
  );
}

function insideWindow(
  weights: readonly LoggedWeight[],
  window: TrendWindow,
): readonly LoggedWeight[] {
  return weights.filter(
    (weight) =>
      compareCalendarDates(weight.date, window.from) >= 0 &&
      compareCalendarDates(weight.date, window.to) <= 0,
  );
}

function spanInDays(
  weights: readonly LoggedWeight[],
  window: TrendWindow,
): number {
  const offsets = weights.map((weight) =>
    daysBetween(window.from, weight.date),
  );
  return Math.max(...offsets) - Math.min(...offsets);
}

interface Line {
  readonly slope: number;
  readonly intercept: number;
}

function leastSquares(points: readonly (readonly [number, number])[]): Line {
  const count = points.length;
  const meanX = points.reduce((sum, [x]) => sum + x, 0) / count;
  const meanY = points.reduce((sum, [, y]) => sum + y, 0) / count;
  const covariance = points.reduce(
    (sum, [x, y]) => sum + (x - meanX) * (y - meanY),
    0,
  );
  const variance = points.reduce((sum, [x]) => sum + (x - meanX) ** 2, 0);
  const slope = covariance / variance;
  return { slope, intercept: meanY - slope * meanX };
}

export function weightTrend(
  weights: readonly LoggedWeight[],
): WeightTrend | null {
  const latest = latestOf(weights);
  if (latest === null) {
    return null;
  }
  const window = trendWindowEndingOn(latest.date);
  const inside = insideWindow(weights, window);
  if (
    inside.length < TREND_MIN_WEIGHTS ||
    spanInDays(inside, window) < TREND_MIN_SPAN_DAYS
  ) {
    return null;
  }
  const line = leastSquares(
    inside.map((weight) => [
      daysBetween(latest.date, weight.date),
      weight.weightKg,
    ]),
  );
  return {
    window,
    weightCount: inside.length,
    kgPerDay: line.slope,
    fittedLatestKg: line.intercept,
  };
}

export function kgPerWeekOf(trend: WeightTrend): number {
  return trend.kgPerDay * DAYS_PER_WEEK;
}

export function fittedWeightAt(trend: WeightTrend, date: CalendarDate): number {
  return (
    trend.fittedLatestKg + trend.kgPerDay * daysBetween(trend.window.to, date)
  );
}

export function projectedDateOf(
  trend: WeightTrend,
  targetWeightKg: number | null,
): CalendarDate | null {
  if (targetWeightKg === null) {
    return null;
  }
  const remainingKg = targetWeightKg - trend.fittedLatestKg;
  if (roundTo(remainingKg, NOISE_DECIMALS) === 0) {
    return trend.window.to;
  }
  if (trend.kgPerDay * remainingKg <= 0) {
    return null;
  }
  const days = Math.ceil(roundTo(remainingKg / trend.kgPerDay, NOISE_DECIMALS));
  return days > UNREACHABLE_AFTER_DAYS ? null : addDays(trend.window.to, days);
}

export function projectionEnd(
  trend: WeightTrend,
  projectedDate: CalendarDate | null,
): CalendarDate {
  const horizon = addDays(
    trend.window.to,
    PROJECTION_MAX_WEEKS * DAYS_PER_WEEK,
  );
  return projectedDate !== null &&
    compareCalendarDates(projectedDate, horizon) < 0
    ? projectedDate
    : horizon;
}

export function projectionPoints(
  trend: WeightTrend,
  projectedDate: CalendarDate | null,
): readonly ProjectionPoint[] {
  const end = projectionEnd(trend, projectedDate);
  const dates: CalendarDate[] = [trend.window.from, trend.window.to];
  for (
    let date = addDays(trend.window.to, DAYS_PER_WEEK);
    compareCalendarDates(date, end) < 0;
    date = addDays(date, DAYS_PER_WEEK)
  ) {
    dates.push(date);
  }
  if (compareCalendarDates(end, trend.window.to) > 0) {
    dates.push(end);
  }
  return dates.map((date) => ({
    date,
    weightKg: fittedWeightAt(trend, date),
  }));
}
