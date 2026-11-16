import type { VolumeUnit } from "../gym/exercise-progress.js";
import type { InsightUnit } from "./insight-values.js";
import type { Direction, Metric, Polarity } from "./metric.js";

type Words = Readonly<Record<Direction, string>>;

const HIGHEST_LOWEST: Words = { high: "highest", low: "lowest" };
const MOST_FEWEST: Words = { high: "most", low: "fewest" };
const LONGEST_SHORTEST: Words = { high: "longest", low: "shortest" };
const MOST_LEAST: Words = { high: "most", low: "least" };

export const SLEEP_SCORE: Metric = {
  period: "night",
  polarity: "higher",
  growth: "complete",
  unit: "score",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const SLEEP_DURATION: Metric = {
  period: "night",
  polarity: "higher",
  growth: "complete",
  unit: "duration",
  words: LONGEST_SHORTEST,
  comparedWithAverage: true,
};

export const DEEP_SLEEP: Metric = {
  period: "night",
  polarity: "higher",
  growth: "complete",
  unit: "duration",
  words: MOST_LEAST,
  subject: { leading: "Deep sleep", following: "deep sleep" },
  comparedWithAverage: false,
};

export const RUNNING_DISTANCE: Metric = {
  period: "week",
  polarity: "higher",
  growth: "accumulating",
  unit: "distance",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const STEPS: Metric = {
  period: "day",
  polarity: "higher",
  growth: "accumulating",
  unit: "steps",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const RESTING_HEART_RATE: Metric = {
  period: "day",
  polarity: "lower",
  growth: "complete",
  unit: "heartRate",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const STRESS: Metric = {
  period: "day",
  polarity: "lower",
  growth: "running",
  unit: "score",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const BODY_BATTERY: Metric = {
  period: "day",
  polarity: "higher",
  growth: "accumulating",
  unit: "score",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const ALCOHOLIC_DRINKS: Metric = {
  period: "week",
  polarity: "lower",
  growth: "accumulating",
  unit: "drinks",
  words: MOST_FEWEST,
  comparedWithAverage: true,
};

export const ALCOHOL_FREE_DAYS: Metric = {
  period: "week",
  polarity: "higher",
  growth: "accumulating",
  unit: "days",
  words: MOST_FEWEST,
  comparedWithAverage: true,
};

export const ALCOHOL_ENERGY: Metric = {
  period: "week",
  polarity: "lower",
  growth: "accumulating",
  unit: "kilocalories",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const WATER: Metric = {
  period: "day",
  polarity: "higher",
  growth: "accumulating",
  unit: "volume",
  words: HIGHEST_LOWEST,
  comparedWithAverage: true,
};

export const COFFEE: Metric = {
  period: "day",
  polarity: "neutral",
  growth: "accumulating",
  unit: "cups",
  words: MOST_FEWEST,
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
    words: HIGHEST_LOWEST,
    comparedWithAverage: true,
  };
}

export function weightMetric(polarity: Polarity): Metric {
  return {
    period: "weighIn",
    polarity,
    growth: "complete",
    unit: "weight",
    words: HIGHEST_LOWEST,
    comparedWithAverage: true,
  };
}
