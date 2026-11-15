import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  addDays,
  daysBetween,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import type { LoggedWeight } from "./logged-weight.js";
import {
  PROJECTION_MAX_WEEKS,
  TREND_MIN_SPAN_DAYS,
  TREND_MIN_WEIGHTS,
  TREND_WINDOW_DAYS,
  type WeightTrend,
  fittedWeightAt,
  kgPerWeekOf,
  projectedDateOf,
  projectionPoints,
  trendWindowEndingOn,
  weightTrend,
} from "./trend.js";

const LATEST = unsafeCalendarDate(2026, 11, 13);

function weighed(offset: number, weightKg: number): LoggedWeight {
  return { date: addDays(LATEST, offset), weightKg };
}

function straightLine(
  kgPerDay: number,
  offsets: readonly number[],
): LoggedWeight[] {
  return offsets.map((offset) => weighed(offset, 100 + kgPerDay * offset));
}

const EVERY_OTHER_DAY = Array.from(
  { length: 14 },
  (_, index) => -26 + index * 2,
);

function trendOf(weights: readonly LoggedWeight[]): WeightTrend {
  const trend = weightTrend(weights);
  if (trend === null) {
    throw new Error("expected a trend");
  }
  return trend;
}

const text = (date: CalendarDate | null): string | null =>
  date === null ? null : formatCalendarDate(date);

describe("the trend window", () => {
  it("covers the 28 days ending at the latest weight", () => {
    expect(TREND_WINDOW_DAYS).toBe(28);
    const window = trendWindowEndingOn(LATEST);
    expect(text(window.from)).toBe("2026-10-17");
    expect(text(window.to)).toBe("2026-11-13");
  });
});

describe("weightTrend", () => {
  it("recovers an exact straight line", () => {
    const trend = trendOf(straightLine(-0.1, EVERY_OTHER_DAY));
    expect(trend.kgPerDay).toBeCloseTo(-0.1, 10);
    expect(kgPerWeekOf(trend)).toBeCloseTo(-0.7, 10);
    expect(trend.fittedLatestKg).toBeCloseTo(100, 10);
    expect(trend.weightCount).toBe(14);
  });

  it("fits the least-squares line through noisy weights", () => {
    const trend = trendOf([
      weighed(-21, 101),
      weighed(-14, 100.4),
      weighed(-7, 100.6),
      weighed(0, 99.8),
    ]);
    expect(kgPerWeekOf(trend)).toBeCloseTo(-0.34, 10);
    expect(trend.fittedLatestKg).toBeCloseTo(99.94, 10);
    expect(fittedWeightAt(trend, addDays(LATEST, -21))).toBeCloseTo(100.96, 10);
  });

  it("ignores weights older than the window", () => {
    const trend = trendOf([
      weighed(-28, 140),
      ...straightLine(-0.1, EVERY_OTHER_DAY),
    ]);
    expect(trend.kgPerDay).toBeCloseTo(-0.1, 10);
    expect(trend.weightCount).toBe(14);
  });

  it("needs at least four weights", () => {
    expect(TREND_MIN_WEIGHTS).toBe(4);
    expect(weightTrend(straightLine(-0.1, [-27, -14, 0]))).toBeNull();
    expect(weightTrend(straightLine(-0.1, [-27, -14, -7, 0]))).not.toBeNull();
  });

  it("needs the weights to span at least fourteen days", () => {
    expect(TREND_MIN_SPAN_DAYS).toBe(14);
    expect(weightTrend(straightLine(-0.1, [-13, -9, -4, 0]))).toBeNull();
    expect(weightTrend(straightLine(-0.1, [-14, -9, -4, 0]))).not.toBeNull();
  });

  it("is absent without any weight", () => {
    expect(weightTrend([])).toBeNull();
  });

  it("does not depend on the order of the weights", () => {
    const weights = straightLine(-0.1, EVERY_OTHER_DAY);
    expect(weightTrend([...weights].reverse())).toEqual(weightTrend(weights));
  });
});

describe("projectedDateOf", () => {
  const losing = trendOf(straightLine(-0.1, EVERY_OTHER_DAY));

  it("is the first day the fitted line reaches the target", () => {
    expect(text(projectedDateOf(losing, 80))).toBe(text(addDays(LATEST, 200)));
    expect(text(projectedDateOf(losing, 99.95))).toBe(text(addDays(LATEST, 1)));
  });

  it("is absent when the slope goes away from the target", () => {
    expect(projectedDateOf(losing, 110)).toBeNull();
    const gaining = trendOf(straightLine(0.1, EVERY_OTHER_DAY));
    expect(projectedDateOf(gaining, 80)).toBeNull();
    expect(text(projectedDateOf(gaining, 110))).toBe(
      text(addDays(LATEST, 100)),
    );
  });

  it("is absent with a flat trend or without a target", () => {
    const flat = trendOf(straightLine(0, EVERY_OTHER_DAY));
    expect(projectedDateOf(flat, 80)).toBeNull();
    expect(projectedDateOf(losing, null)).toBeNull();
  });

  it("is the latest weight date when the fitted line is on the target", () => {
    expect(text(projectedDateOf(losing, 100))).toBe(text(LATEST));
  });

  it("is absent when the target is more than a century away", () => {
    const crawling = trendOf(straightLine(-0.0001, EVERY_OTHER_DAY));
    expect(projectedDateOf(crawling, 80)).toBeNull();
  });
});

describe("projectionPoints", () => {
  const losing = trendOf(straightLine(-0.1, EVERY_OTHER_DAY));

  it("start at the window start, pass the latest weight date and go weekly to the projected date", () => {
    const points = projectionPoints(losing, projectedDateOf(losing, 80));
    expect(points.map((point) => daysBetween(LATEST, point.date))).toEqual([
      -27,
      0,
      ...Array.from({ length: 28 }, (_, index) => (index + 1) * 7),
      200,
    ]);
    expect(points[0]?.weightKg).toBeCloseTo(102.7, 10);
    expect(points.at(-1)?.weightKg).toBeCloseTo(80, 10);
  });

  it("stop after 52 weeks when the target is further away", () => {
    const slow = trendOf(straightLine(-0.01, EVERY_OTHER_DAY));
    const points = projectionPoints(slow, projectedDateOf(slow, 80));
    expect(daysBetween(LATEST, points.at(-1)?.date ?? LATEST)).toBe(
      PROJECTION_MAX_WEEKS * 7,
    );
    expect(points).toHaveLength(2 + PROJECTION_MAX_WEEKS);
  });

  it("run 52 weeks without a projected date", () => {
    const points = projectionPoints(losing, null);
    expect(daysBetween(LATEST, points.at(-1)?.date ?? LATEST)).toBe(364);
  });

  it("stop at the latest weight date when the target is reached there", () => {
    const points = projectionPoints(losing, LATEST);
    expect(points.map((point) => text(point.date))).toEqual([
      "2026-10-17",
      "2026-11-13",
    ]);
  });
});
