import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  FIRST_THRESHOLD_KG,
  LAST_THRESHOLD_WITHOUT_TARGET_KG,
  THRESHOLD_STEP_KG,
  type ThresholdSources,
  isThresholdReached,
  nextThreshold,
  weightThresholds,
} from "./next-threshold.js";
import { type WeightTrend, weightTrend } from "./trend.js";

const LATEST = unsafeCalendarDate(2026, 11, 13);

const EVERY_OTHER_DAY = Array.from(
  { length: 14 },
  (_, index) => -26 + index * 2,
);

function straightTrend(latestKg: number, kgPerDay: number): WeightTrend {
  const trend = weightTrend(
    EVERY_OTHER_DAY.map((offset) => ({
      date: addDays(LATEST, offset),
      weightKg: latestKg + kgPerDay * offset,
    })),
  );
  if (trend === null) {
    throw new Error("expected a trend");
  }
  return trend;
}

function sources(overrides: Partial<ThresholdSources>): ThresholdSources {
  return {
    startWeightKg: 111.5,
    latestWeightKg: 101.7,
    targetWeightKg: 80,
    trend: null,
    today: LATEST,
    ...overrides,
  };
}

const text = (date: CalendarDate | null | undefined): string | null =>
  date === null || date === undefined ? null : formatCalendarDate(date);

describe("weightThresholds", () => {
  it("go every 5 kg from 100 down to the target, then the target itself", () => {
    expect(FIRST_THRESHOLD_KG).toBe(100);
    expect(THRESHOLD_STEP_KG).toBe(5);
    expect(weightThresholds(78)).toEqual([100, 95, 90, 85, 80, 78]);
    expect(weightThresholds(82.5)).toEqual([100, 95, 90, 85, 82.5]);
  });

  it("do not repeat a target that falls on a step", () => {
    expect(weightThresholds(80)).toEqual([100, 95, 90, 85, 80]);
    expect(weightThresholds(90)).toEqual([100, 95, 90]);
  });

  it("are the fixed list from 100 to 80 without a target", () => {
    expect(LAST_THRESHOLD_WITHOUT_TARGET_KG).toBe(80);
    expect(weightThresholds(null)).toEqual([100, 95, 90, 85, 80]);
  });

  it("are the target alone when it is 100 kg or more", () => {
    expect(weightThresholds(100)).toEqual([100]);
    expect(weightThresholds(104)).toEqual([104]);
  });
});

describe("nextThreshold", () => {
  it("is the first threshold below the latest weight, measured from the journey start above 100 kg", () => {
    expect(nextThreshold(sources({}))).toEqual({
      thresholdKg: 100,
      fromKg: 111.5,
      remainingKg: 1.7,
      progress: 0.852174,
      estimatedDate: null,
    });
  });

  it("is measured from the previous threshold once under 100 kg", () => {
    expect(nextThreshold(sources({ latestWeightKg: 97.4 }))).toEqual({
      thresholdKg: 95,
      fromKg: 100,
      remainingKg: 2.4,
      progress: 0.52,
      estimatedDate: null,
    });
  });

  it("keeps a threshold while the weight is exactly on it, and moves on just below", () => {
    expect(nextThreshold(sources({ latestWeightKg: 95 }))).toMatchObject({
      thresholdKg: 95,
      fromKg: 100,
      remainingKg: 0,
      progress: 1,
    });
    expect(nextThreshold(sources({ latestWeightKg: 100 }))).toMatchObject({
      thresholdKg: 100,
      fromKg: 111.5,
      remainingKg: 0,
      progress: 1,
    });
    expect(nextThreshold(sources({ latestWeightKg: 94.9 }))).toMatchObject({
      thresholdKg: 90,
      fromKg: 95,
      remainingKg: 4.9,
    });
  });

  it("is measured from the journey start when it lies under the previous threshold", () => {
    expect(
      nextThreshold(sources({ startWeightKg: 97, latestWeightKg: 96 })),
    ).toMatchObject({ thresholdKg: 95, fromKg: 97, progress: 0.5 });
  });

  it("ends with the target weight itself", () => {
    expect(
      nextThreshold(sources({ targetWeightKg: 78, latestWeightKg: 79 })),
    ).toMatchObject({
      thresholdKg: 78,
      fromKg: 80,
      remainingKg: 1,
      progress: 0.5,
    });
  });

  it("reaches a target that falls on a step at the target itself", () => {
    expect(
      nextThreshold(sources({ targetWeightKg: 80, latestWeightKg: 80.1 })),
    ).toMatchObject({ thresholdKg: 80, fromKg: 85 });
    expect(
      nextThreshold(sources({ targetWeightKg: 80, latestWeightKg: 80 })),
    ).toBeNull();
  });

  it("is absent once the target is reached or passed", () => {
    expect(
      nextThreshold(sources({ targetWeightKg: 78, latestWeightKg: 78 })),
    ).toBeNull();
    expect(
      nextThreshold(sources({ targetWeightKg: 78, latestWeightKg: 77.4 })),
    ).toBeNull();
  });

  it("follows the fixed list without a target and is absent only under 80 kg", () => {
    expect(
      nextThreshold(sources({ targetWeightKg: null, latestWeightKg: 81.2 })),
    ).toMatchObject({ thresholdKg: 80, fromKg: 85, remainingKg: 1.2 });
    expect(
      nextThreshold(sources({ targetWeightKg: null, latestWeightKg: 80 })),
    ).toMatchObject({ thresholdKg: 80, fromKg: 85, remainingKg: 0 });
    expect(
      nextThreshold(sources({ targetWeightKg: null, latestWeightKg: 79.9 })),
    ).toBeNull();
  });

  it("is absent without a weight", () => {
    expect(
      nextThreshold(sources({ startWeightKg: null, latestWeightKg: null })),
    ).toBeNull();
  });

  it("shows no progress while the weight is above the journey start", () => {
    expect(nextThreshold(sources({ latestWeightKg: 112.5 }))).toMatchObject({
      thresholdKg: 100,
      fromKg: 111.5,
      remainingKg: 12.5,
      progress: 0,
    });
  });

  it("estimates the day the trend line reaches the threshold", () => {
    const threshold = nextThreshold(
      sources({ latestWeightKg: 97.4, trend: straightTrend(97.4, -0.1) }),
    );

    expect(threshold?.thresholdKg).toBe(95);
    expect(text(threshold?.estimatedDate)).toBe(text(addDays(LATEST, 24)));
  });

  it("gives no estimate when the trend goes the wrong way or is flat", () => {
    expect(
      nextThreshold(
        sources({ latestWeightKg: 97.4, trend: straightTrend(97.4, 0.1) }),
      )?.estimatedDate,
    ).toBeNull();
    expect(
      nextThreshold(
        sources({ latestWeightKg: 97.4, trend: straightTrend(97.4, 0) }),
      )?.estimatedDate,
    ).toBeNull();
  });

  it("gives no estimate when the trend line is already under the threshold", () => {
    expect(
      nextThreshold(
        sources({ latestWeightKg: 95.3, trend: straightTrend(94.8, -0.1) }),
      ),
    ).toMatchObject({ thresholdKg: 95, estimatedDate: null });
  });

  it("gives no estimate that is not after today", () => {
    const trend = straightTrend(97.4, -0.1);

    expect(
      text(
        nextThreshold(
          sources({
            latestWeightKg: 97.4,
            trend,
            today: addDays(LATEST, 23),
          }),
        )?.estimatedDate,
      ),
    ).toBe(text(addDays(LATEST, 24)));
    expect(
      nextThreshold(
        sources({ latestWeightKg: 97.4, trend, today: addDays(LATEST, 24) }),
      )?.estimatedDate,
    ).toBeNull();
  });
});

describe("isThresholdReached", () => {
  it("is reached only strictly below an intermediate threshold", () => {
    expect(isThresholdReached(100, 100.1, 80)).toBe(false);
    expect(isThresholdReached(100, 100, 80)).toBe(false);
    expect(isThresholdReached(100, 99.9, 80)).toBe(true);
    expect(isThresholdReached(80, 80, null)).toBe(false);
  });

  it("is reached at the target weight itself", () => {
    expect(isThresholdReached(80, 80.1, 80)).toBe(false);
    expect(isThresholdReached(80, 80, 80)).toBe(true);
    expect(isThresholdReached(78, 77.5, 78)).toBe(true);
  });
});
