import type { InsightSentence } from "./insight-wording.js";

export const INSIGHT_AREAS = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "gym",
] as const;

export const INSIGHT_CHARTS = [
  "weight",
  "sleepScore",
  "sleepStages",
  "runningDistance",
  "steps",
  "restingHeartRate",
  "stress",
  "bodyBattery",
  "alcoholicDrinks",
  "alcoholFreeDays",
  "alcoholEnergy",
  "water",
  "coffee",
  "gymVolume",
] as const;

export type InsightArea = (typeof INSIGHT_AREAS)[number];
export type InsightChart = (typeof INSIGHT_CHARTS)[number];

export interface ChartSentence {
  readonly chart: InsightChart;
  readonly exerciseId: number | null;
  readonly insight: InsightSentence | null;
}
