import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import type { LoggedWeight } from "./logged-weight.js";
import {
  PLAN_HEADLINES,
  PLAN_HEADLINE_TONES,
  planHeadline,
  planHeadlineAsOf,
  planHeadlineOf,
} from "./plan-headline.js";
import type { WeightPlan } from "./weight-plan.js";

const HALFWAY = unsafeCalendarDate(2026, 11, 13);

const PLAN: WeightPlan = {
  startDate: addDays(HALFWAY, -100),
  startWeightKg: 101,
  targetDate: addDays(HALFWAY, 100),
  targetWeightKg: 80,
};

function weightsEndingAt(
  latestKg: number,
  kgPerDay: number,
): readonly LoggedWeight[] {
  return Array.from({ length: 14 }, (_, index) => {
    const offset = -26 + index * 2;
    return {
      date: addDays(HALFWAY, offset),
      weightKg: latestKg + kgPerDay * offset,
    };
  });
}

function latestOf(weights: readonly LoggedWeight[]): LoggedWeight {
  const latest = weights.at(-1);
  if (latest === undefined) {
    throw new Error("expected a weight");
  }
  return latest;
}

describe("planHeadline", () => {
  it.each([
    ["inside", "ahead", "on_track", "positive"],
    ["inside", "on_track", "on_track", "positive"],
    ["inside", "behind", "slowing_down", "neutral"],
    ["inside", "no_trend", "not_enough_data", "neutral"],
    ["behind", "ahead", "catching_up", "neutral"],
    ["behind", "on_track", "catching_up", "neutral"],
    ["behind", "behind", "behind_plan", "negative"],
    ["behind", "no_trend", "not_enough_data", "neutral"],
    ["ahead", "ahead", "faster_than_planned", "neutral"],
    ["ahead", "on_track", "faster_than_planned", "neutral"],
    ["ahead", "behind", "faster_than_planned", "neutral"],
    ["ahead", "no_trend", "faster_than_planned", "neutral"],
  ] as const)(
    "reads a weight %s the corridor with a trend %s as %s (%s)",
    (corridor, trend, code, tone) => {
      expect(planHeadline(corridor, trend)).toEqual({ code, tone });
    },
  );

  it.each([
    ["ahead", "on_track", "positive"],
    ["on_track", "on_track", "positive"],
    ["behind", "behind_plan", "negative"],
    ["no_trend", "not_enough_data", "neutral"],
  ] as const)(
    "falls back on the trend %s when the corridor is unknown",
    (trend, code, tone) => {
      expect(planHeadline(null, trend)).toEqual({ code, tone });
    },
  );

  it("only gives known codes and tones", () => {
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

describe("planHeadlineOf", () => {
  it("has no headline without a plan", () => {
    expect(planHeadlineOf(null, null, null)).toBeNull();
    expect(planHeadlineOf(null, "inside", "on_track")).toBeNull();
  });

  it("reads a plan without a trend position as not enough data", () => {
    expect(planHeadlineOf(PLAN, null, null)).toEqual({
      code: "not_enough_data",
      tone: "neutral",
    });
  });

  it("reads the corridor and the trend of a plan", () => {
    expect(planHeadlineOf(PLAN, "behind", "on_track")).toEqual({
      code: "catching_up",
      tone: "neutral",
    });
  });
});

describe("planHeadlineAsOf", () => {
  it.each([
    [90, -0.1, "on_track"],
    [90, -0.05, "slowing_down"],
    [96, -0.2, "catching_up"],
    [96, -0.05, "behind_plan"],
    [85, -0.05, "faster_than_planned"],
  ] as const)(
    "reads %f kg halfway, changing by %f kg a day, as %s",
    (latestKg, kgPerDay, code) => {
      const weights = weightsEndingAt(latestKg, kgPerDay);

      expect(planHeadlineAsOf(PLAN, latestOf(weights), weights)?.code).toBe(
        code,
      );
    },
  );

  it("lacks data with a single weight inside the corridor", () => {
    const latest = { date: HALFWAY, weightKg: 90 };

    expect(planHeadlineAsOf(PLAN, latest, [latest])?.code).toBe(
      "not_enough_data",
    );
  });

  it("ignores the weights logged after the weight it reads", () => {
    const weights = weightsEndingAt(90, -0.1);
    const later = [
      ...weights,
      { date: addDays(HALFWAY, 2), weightKg: 99 },
      { date: addDays(HALFWAY, 4), weightKg: 99 },
    ];

    expect(planHeadlineAsOf(PLAN, latestOf(weights), later)?.code).toBe(
      "on_track",
    );
  });

  it("falls back on the trend for a weight logged before the plan starts", () => {
    const early: WeightPlan = { ...PLAN, startDate: addDays(HALFWAY, 10) };
    const weights = weightsEndingAt(96, -0.05);

    expect(planHeadlineAsOf(early, latestOf(weights), weights)?.code).toBe(
      "behind_plan",
    );
  });

  it("has no headline without a plan or without a weight", () => {
    const weights = weightsEndingAt(90, -0.1);

    expect(planHeadlineAsOf(null, latestOf(weights), weights)).toBeNull();
    expect(planHeadlineAsOf(PLAN, null, weights)).toBeNull();
  });
});
