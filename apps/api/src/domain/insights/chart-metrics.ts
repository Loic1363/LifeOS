import type { VolumeUnit } from "../gym/exercise-progress.js";
import type { InsightUnit } from "./insight-values.js";
import type { Metric, Polarity } from "./metric.js";

export const SLEEP_SCORE: Metric = {
  period: "night",
  polarity: "higher",
  growth: "complete",
  unit: "score",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const SLEEP_DURATION: Metric = {
  period: "night",
  polarity: "higher",
  growth: "complete",
  unit: "duration",
  extremes: "longestShortest",
  comparedWithAverage: true,
};

export const DEEP_SLEEP: Metric = {
  period: "night",
  polarity: "higher",
  growth: "complete",
  unit: "duration",
  extremes: "mostLeast",
  subject: "deepSleep",
  comparedWithAverage: false,
};

export const RUNNING_DISTANCE: Metric = {
  period: "week",
  polarity: "higher",
  growth: "accumulating",
  unit: "distance",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const STEPS: Metric = {
  period: "day",
  polarity: "higher",
  growth: "accumulating",
  unit: "steps",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const RESTING_HEART_RATE: Metric = {
  period: "day",
  polarity: "lower",
  growth: "complete",
  unit: "heartRate",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const STRESS: Metric = {
  period: "day",
  polarity: "lower",
  growth: "running",
  unit: "score",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const BODY_BATTERY: Metric = {
  period: "day",
  polarity: "higher",
  growth: "accumulating",
  unit: "score",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const ALCOHOLIC_DRINKS: Metric = {
  period: "week",
  polarity: "lower",
  growth: "accumulating",
  unit: "drinks",
  extremes: "mostFewest",
  comparedWithAverage: true,
};

export const ALCOHOL_FREE_DAYS: Metric = {
  period: "week",
  polarity: "higher",
  growth: "accumulating",
  unit: "days",
  extremes: "mostFewest",
  comparedWithAverage: true,
};

export const ALCOHOL_ENERGY: Metric = {
  period: "week",
  polarity: "lower",
  growth: "accumulating",
  unit: "kilocalories",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const WATER: Metric = {
  period: "day",
  polarity: "higher",
  growth: "accumulating",
  unit: "volume",
  extremes: "highestLowest",
  comparedWithAverage: true,
};

export const COFFEE: Metric = {
  period: "day",
  polarity: "neutral",
  growth: "accumulating",
  unit: "cups",
  extremes: "mostFewest",
  comparedWithAverage: true,
};

const GYM_VOLUME_UNITS: Readonly<Record<VolumeUnit, InsightUnit>> = {
  kg: "load",
  reps: "reps",
  seconds: "hold",
};

export function gymVolumeMetric(unit: VolumeUnit): Metric {
  return {
    period: "week",
    polarity: "higher",
    growth: "accumulating",
    unit: GYM_VOLUME_UNITS[unit],
    extremes: "highestLowest",
    comparedWithAverage: true,
  };
}

export function weightMetric(polarity: Polarity): Metric {
  return {
    period: "weighIn",
    polarity,
    growth: "complete",
    unit: "weight",
    extremes: "highestLowest",
    comparedWithAverage: true,
  };
}
