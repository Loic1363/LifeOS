import type { InsightUnit } from "./insight-values.js";

export const POLARITIES = ["higher", "lower", "neutral"] as const;
export const PERIOD_KINDS = ["night", "day", "week", "weighIn"] as const;
export const GROWTHS = ["complete", "accumulating", "running"] as const;
export const TONES = ["good", "bad", "neutral"] as const;

export type Polarity = (typeof POLARITIES)[number];
export type PeriodKind = (typeof PERIOD_KINDS)[number];
export type Growth = (typeof GROWTHS)[number];
export type Tone = (typeof TONES)[number];
export type Direction = "high" | "low";

export type MetricExtremes =
  "highestLowest" | "mostFewest" | "longestShortest" | "mostLeast";
export type MetricSubject = "deepSleep";

export interface Metric {
  readonly period: PeriodKind;
  readonly polarity: Polarity;
  readonly growth: Growth;
  readonly unit: InsightUnit;
  readonly extremes: MetricExtremes;
  readonly subject?: MetricSubject;
  readonly comparedWithAverage: boolean;
}

export function toneOf(polarity: Polarity, direction: Direction): Tone {
  if (polarity === "neutral") {
    return "neutral";
  }
  const wanted: Direction = polarity === "higher" ? "high" : "low";
  return direction === wanted ? "good" : "bad";
}
