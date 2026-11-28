import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import type { LoggedWeight } from "./logged-weight.js";
import {
  completeWeights,
  estimatedWeights,
  missingDayCount,
} from "./weight-completion.js";
import { DAILY_NOISE_KG } from "./weight-fluctuation.js";

const ANCHOR: LoggedWeight = {
  date: unsafeCalendarDate(2026, 10, 28),
  weightKg: 103.6,
};
const TODAY: LoggedWeight = {
  date: unsafeCalendarDate(2026, 11, 27),
  weightKg: 99.4,
};
const ROUNDING_KG = 0.05;

function onPath(day: LoggedWeight): number {
  const span = daysBetween(ANCHOR.date, TODAY.date);
  const index = daysBetween(ANCHOR.date, day.date);
  return ANCHOR.weightKg + ((TODAY.weightKg - ANCHOR.weightKg) * index) / span;
}

describe("estimatedWeights", () => {
  const estimates = estimatedWeights(ANCHOR, TODAY);

  it("gives one weight to every day between the last weight and today", () => {
    expect(estimates.map((day) => formatCalendarDate(day.date))).toEqual(
      Array.from({ length: 29 }, (_, index) =>
        formatCalendarDate(addDays(ANCHOR.date, index + 1)),
      ),
    );
  });

  it("never gives a weight to the day of the last weight nor to today", () => {
    const days = estimates.map((day) => formatCalendarDate(day.date));

    expect(days).not.toContain("2026-10-28");
    expect(days).not.toContain("2026-11-27");
  });

  it("stays close to the straight path from the last weight to today's", () => {
    for (const day of estimates) {
      expect(Math.abs(day.weightKg - onPath(day))).toBeLessThanOrEqual(
        DAILY_NOISE_KG + ROUNDING_KG,
      );
    }
  });

  it("joins both ends without a jump", () => {
    const first = estimates[0];
    const last = estimates.at(-1);
    if (first === undefined || last === undefined) {
      throw new Error("no estimate");
    }

    expect(Math.abs(first.weightKg - onPath(first))).toBeLessThanOrEqual(
      DAILY_NOISE_KG / 3 + ROUNDING_KG,
    );
    expect(Math.abs(last.weightKg - onPath(last))).toBeLessThanOrEqual(
      DAILY_NOISE_KG / 3 + ROUNDING_KG,
    );
  });

  it("fluctuates from day to day instead of following a straight line", () => {
    const changes = estimates
      .slice(1)
      .map((day, index) => day.weightKg - (estimates[index]?.weightKg ?? 0));
    const rises = changes.filter((change) => change > 0).length;
    const falls = changes.filter((change) => change < 0).length;
    const offPath = estimates.filter(
      (day) => Math.abs(day.weightKg - onPath(day)) > ROUNDING_KG,
    ).length;

    expect(rises).toBeGreaterThanOrEqual(5);
    expect(falls).toBeGreaterThanOrEqual(5);
    expect(offPath).toBeGreaterThanOrEqual(10);
  });

  it("reads as a scale does, to one decimal", () => {
    for (const day of estimates) {
      expect(
        Math.abs(day.weightKg * 10 - Math.round(day.weightKg * 10)),
      ).toBeLessThan(1e-9);
    }
  });

  it("gives the same weights for the same input", () => {
    expect(estimatedWeights(ANCHOR, TODAY)).toEqual(estimates);
  });

  it("gives other weights when today's weight differs", () => {
    expect(estimatedWeights(ANCHOR, { ...TODAY, weightKg: 99.5 })).not.toEqual(
      estimates,
    );
  });

  it("estimates nothing when no day is missing", () => {
    expect(
      estimatedWeights(
        { date: unsafeCalendarDate(2026, 11, 26), weightKg: 99.8 },
        TODAY,
      ),
    ).toEqual([]);
    expect(estimatedWeights({ ...TODAY, weightKg: 99.8 }, TODAY)).toEqual([]);
  });

  it("fills a single missing day between two close weights", () => {
    const single = estimatedWeights(
      { date: unsafeCalendarDate(2026, 11, 25), weightKg: 100 },
      TODAY,
    );

    expect(single).toHaveLength(1);
    expect(single[0]?.weightKg).toBeGreaterThanOrEqual(99.4);
    expect(single[0]?.weightKg).toBeLessThanOrEqual(100);
  });

  it("keeps a weight inside what a day accepts", () => {
    const low = estimatedWeights(
      { date: unsafeCalendarDate(2026, 11, 1), weightKg: 20 },
      { date: unsafeCalendarDate(2026, 11, 27), weightKg: 20 },
    );

    expect(Math.min(...low.map((day) => day.weightKg))).toBe(20);
  });
});

describe("completeWeights", () => {
  it("keeps today's weight exactly as entered", () => {
    const completion = completeWeights(ANCHOR, { ...TODAY, weightKg: 99.37 });

    expect(completion.today.weightKg).toBe(99.37);
    expect(completion.estimates).toHaveLength(29);
  });

  it("completes nothing when no weight was ever recorded", () => {
    expect(completeWeights(null, TODAY)).toEqual({
      anchor: null,
      today: TODAY,
      estimates: [],
    });
  });
});

describe("missingDayCount", () => {
  it("counts the days strictly between the last weight and today", () => {
    expect(missingDayCount(ANCHOR, TODAY.date)).toBe(29);
    expect(missingDayCount({ ...TODAY, weightKg: 1 }, TODAY.date)).toBe(0);
    expect(missingDayCount(null, TODAY.date)).toBe(0);
  });
});
