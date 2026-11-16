import { describe, expect, it } from "vitest";
import {
  ALCOHOLIC_DRINKS,
  ALCOHOL_ENERGY,
  ALCOHOL_FREE_DAYS,
  BODY_BATTERY,
  COFFEE,
  DEEP_SLEEP,
  RESTING_HEART_RATE,
  RUNNING_DISTANCE,
  SLEEP_DURATION,
  SLEEP_SCORE,
  STEPS,
  STRESS,
  WATER,
  gymVolumeMetric,
  weightMetric,
} from "./chart-metrics.js";
import { type Metric, toneOf } from "./metric.js";

function summary(metric: Metric) {
  return [metric.period, metric.polarity, metric.growth, metric.unit];
}

describe("toneOf", () => {
  it("reads a high as good when higher is better and a low as bad", () => {
    expect(toneOf("higher", "high")).toBe("good");
    expect(toneOf("higher", "low")).toBe("bad");
  });

  it("reads a low as good when lower is better and a high as bad", () => {
    expect(toneOf("lower", "low")).toBe("good");
    expect(toneOf("lower", "high")).toBe("bad");
  });

  it("stays neutral for a neutral metric", () => {
    expect(toneOf("neutral", "high")).toBe("neutral");
    expect(toneOf("neutral", "low")).toBe("neutral");
  });
});

describe("the metric of each chart", () => {
  it("is higher is better for sleep, activity, Body Battery, alcohol-free days, water and gym volume", () => {
    expect(summary(SLEEP_SCORE)).toEqual([
      "night",
      "higher",
      "complete",
      "score",
    ]);
    expect(summary(SLEEP_DURATION)).toEqual([
      "night",
      "higher",
      "complete",
      "duration",
    ]);
    expect(summary(DEEP_SLEEP)).toEqual([
      "night",
      "higher",
      "complete",
      "duration",
    ]);
    expect(summary(RUNNING_DISTANCE)).toEqual([
      "week",
      "higher",
      "accumulating",
      "distance",
    ]);
    expect(summary(STEPS)).toEqual(["day", "higher", "accumulating", "steps"]);
    expect(summary(BODY_BATTERY)).toEqual([
      "day",
      "higher",
      "accumulating",
      "score",
    ]);
    expect(summary(ALCOHOL_FREE_DAYS)).toEqual([
      "week",
      "higher",
      "accumulating",
      "days",
    ]);
    expect(summary(WATER)).toEqual(["day", "higher", "accumulating", "volume"]);
  });

  it("is lower is better for the resting heart rate, stress, alcoholic drinks and alcohol energy", () => {
    expect(summary(RESTING_HEART_RATE)).toEqual([
      "day",
      "lower",
      "complete",
      "heartRate",
    ]);
    expect(summary(STRESS)).toEqual(["day", "lower", "running", "score"]);
    expect(summary(ALCOHOLIC_DRINKS)).toEqual([
      "week",
      "lower",
      "accumulating",
      "drinks",
    ]);
    expect(summary(ALCOHOL_ENERGY)).toEqual([
      "week",
      "lower",
      "accumulating",
      "kilocalories",
    ]);
  });

  it("is neutral for coffee", () => {
    expect(summary(COFFEE)).toEqual(["day", "neutral", "accumulating", "cups"]);
  });

  it("measures the gym volume per week in the unit of the exercise", () => {
    expect(summary(gymVolumeMetric("kg"))).toEqual([
      "week",
      "higher",
      "accumulating",
      "load",
    ]);
    expect(gymVolumeMetric("reps").unit).toBe("reps");
    expect(gymVolumeMetric("seconds").unit).toBe("hold");
  });

  it("takes the polarity of the weight from its target and counts weigh-ins", () => {
    expect(summary(weightMetric("lower"))).toEqual([
      "weighIn",
      "lower",
      "complete",
      "weight",
    ]);
    expect(weightMetric("higher").polarity).toBe("higher");
    expect(weightMetric("neutral").polarity).toBe("neutral");
  });

  it("compares every metric with its average, except the second series of a chart", () => {
    expect(DEEP_SLEEP.comparedWithAverage).toBe(false);
    expect(DEEP_SLEEP.subject).toEqual({
      leading: "Deep sleep",
      following: "deep sleep",
    });
    for (const metric of [
      SLEEP_SCORE,
      SLEEP_DURATION,
      RUNNING_DISTANCE,
      STEPS,
      RESTING_HEART_RATE,
      STRESS,
      BODY_BATTERY,
      ALCOHOLIC_DRINKS,
      ALCOHOL_FREE_DAYS,
      ALCOHOL_ENERGY,
      WATER,
      COFFEE,
      gymVolumeMetric("kg"),
      weightMetric("lower"),
    ]) {
      expect(metric.comparedWithAverage).toBe(true);
      expect(metric.subject).toBeUndefined();
    }
  });
});
