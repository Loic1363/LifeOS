import { describe, expect, it } from "vitest";
import {
  PLAN_HEADLINES,
  PLAN_HEADLINE_TONES,
  PLAN_POSITIONS,
  planHeadlineSchema,
  weightPlanResponseSchema,
  weightRangeQuerySchema,
  weightsResponseSchema,
} from "./weight.js";

const NO_TREND = {
  position: null,
  kgPerWeek: null,
  projectedDate: null,
  daysFromTargetDate: null,
  points: [],
};

const EMPTY_JOURNEY = {
  startDate: null,
  startWeightKg: null,
  latestDate: null,
  latestWeightKg: null,
  targetWeightKg: null,
  progress: null,
};

describe("weightRangeQuerySchema", () => {
  it("requires both bounds as calendar dates", () => {
    expect(
      weightRangeQuerySchema.parse({ from: "2020-01-01", to: "2026-11-12" }),
    ).toEqual({ from: "2020-01-01", to: "2026-11-12" });
    expect(
      weightRangeQuerySchema.safeParse({ from: "2020-01-01" }).success,
    ).toBe(false);
  });
});

describe("weightsResponseSchema", () => {
  it("carries a date and a weight and nothing else", () => {
    const weights = {
      weights: [{ date: "2026-11-12", weightKg: 101.2, estimated: false }],
    };

    expect(weightsResponseSchema.parse(weights)).toEqual(weights);
    expect(
      weightsResponseSchema.safeParse({
        weights: [
          { date: "2026-11-12", weightKg: 101.2, estimated: true, mood: 3 },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("weightPlanResponseSchema", () => {
  it("accepts an incomplete plan with no point and no status", () => {
    const response = {
      plan: null,
      headline: null,
      points: [],
      journey: EMPTY_JOURNEY,
      status: null,
      corridorToday: null,
      trend: NO_TREND,
      nextThreshold: null,
    };

    expect(weightPlanResponseSchema.parse(response)).toEqual(response);
  });

  it("accepts a plan with its corridor, journey, status and trend", () => {
    const response = {
      plan: {
        startDate: "2026-09-01",
        startWeightKg: 101,
        targetDate: "2027-06-30",
        targetWeightKg: 80,
      },
      headline: { code: "on_track", tone: "positive" },
      points: [
        { date: "2026-09-01", fastKg: 101, slowKg: 101, middleKg: 101 },
        { date: "2027-06-30", fastKg: 80, slowKg: 80, middleKg: 80 },
      ],
      journey: {
        startDate: "2026-02-01",
        startWeightKg: 111.5,
        latestDate: "2026-11-12",
        latestWeightKg: 97.4,
        targetWeightKg: 80,
        progress: 0.4476,
      },
      status: {
        date: "2026-11-12",
        weightKg: 97.4,
        fastKg: 92.1,
        slowKg: 98.3,
        position: "inside",
        requiredKgPerWeek: -0.53,
      },
      corridorToday: { date: "2026-11-13", fastKg: 92.05, slowKg: 98.27 },
      trend: {
        position: "ahead",
        kgPerWeek: -0.852,
        projectedDate: "2027-04-27",
        daysFromTargetDate: -64,
        points: [
          { date: "2026-10-16", weightKg: 99.5 },
          { date: "2026-11-12", weightKg: 97.3 },
          { date: "2027-04-27", weightKg: 80 },
        ],
      },
      nextThreshold: {
        thresholdKg: 95,
        fromKg: 100,
        remainingKg: 2.4,
        progress: 0.52,
        estimatedDate: "2026-12-02",
      },
    };

    expect(weightPlanResponseSchema.parse(response)).toEqual(response);
  });

  it("refuses a position it does not know", () => {
    expect(
      weightPlanResponseSchema.safeParse({
        plan: null,
        headline: null,
        points: [],
        journey: EMPTY_JOURNEY,
        status: {
          date: "2026-11-12",
          weightKg: 97.4,
          fastKg: 92.1,
          slowKg: 98.3,
          position: "above",
          requiredKgPerWeek: null,
        },
        corridorToday: null,
        trend: NO_TREND,
        nextThreshold: null,
      }).success,
    ).toBe(false);
  });

  it("refuses a plan position it does not know", () => {
    expect(
      weightPlanResponseSchema.safeParse({
        plan: null,
        headline: null,
        points: [],
        journey: EMPTY_JOURNEY,
        status: null,
        corridorToday: null,
        trend: { ...NO_TREND, position: "inside" },
        nextThreshold: null,
      }).success,
    ).toBe(false);
  });

  it("accepts a next threshold exactly at the weight and refuses one that is passed or overfilled", () => {
    const response = {
      plan: null,
      headline: null,
      points: [],
      journey: EMPTY_JOURNEY,
      status: null,
      corridorToday: null,
      trend: NO_TREND,
    };
    const threshold = {
      thresholdKg: 95,
      fromKg: 100,
      remainingKg: 2.4,
      progress: 0.52,
      estimatedDate: null,
    };

    expect(
      weightPlanResponseSchema.safeParse({
        ...response,
        nextThreshold: threshold,
      }).success,
    ).toBe(true);
    expect(
      weightPlanResponseSchema.safeParse({
        ...response,
        nextThreshold: { ...threshold, remainingKg: 0, progress: 1 },
      }).success,
    ).toBe(true);
    expect(
      weightPlanResponseSchema.safeParse({
        ...response,
        nextThreshold: { ...threshold, remainingKg: -0.1 },
      }).success,
    ).toBe(false);
    expect(
      weightPlanResponseSchema.safeParse({
        ...response,
        nextThreshold: { ...threshold, progress: 1.2 },
      }).success,
    ).toBe(false);
  });

  it("knows the four plan positions", () => {
    expect(PLAN_POSITIONS).toEqual(["ahead", "on_track", "behind", "no_trend"]);
  });

  it("requires the headline field, null without a plan", () => {
    expect(
      weightPlanResponseSchema.safeParse({
        plan: null,
        points: [],
        journey: EMPTY_JOURNEY,
        status: null,
        corridorToday: null,
        trend: NO_TREND,
        nextThreshold: null,
      }).success,
    ).toBe(false);
  });
});

describe("planHeadlineSchema", () => {
  it("accepts every headline with every tone", () => {
    for (const code of PLAN_HEADLINES) {
      for (const tone of PLAN_HEADLINE_TONES) {
        expect(planHeadlineSchema.parse({ code, tone })).toEqual({
          code,
          tone,
        });
      }
    }
  });

  it("refuses a code or a tone it does not know", () => {
    expect(
      planHeadlineSchema.safeParse({ code: "ahead", tone: "neutral" }).success,
    ).toBe(false);
    expect(
      planHeadlineSchema.safeParse({ code: "on_track", tone: "warning" })
        .success,
    ).toBe(false);
  });

  it("knows the six headlines and the three tones", () => {
    expect(PLAN_HEADLINES).toEqual([
      "on_track",
      "faster_than_planned",
      "catching_up",
      "slowing_down",
      "behind_plan",
      "not_enough_data",
    ]);
    expect(PLAN_HEADLINE_TONES).toEqual(["positive", "neutral", "negative"]);
  });
});
