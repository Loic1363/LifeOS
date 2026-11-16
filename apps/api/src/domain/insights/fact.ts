import type { Direction, Tone } from "./metric.js";
import type { SeriesPoint } from "./series.js";

export const FACT_RULES = ["record", "streak", "week", "average"] as const;

export type FactRule = (typeof FACT_RULES)[number];

export type StreakSide = "above" | "below" | "onPlan" | "behindPlan";

export type AveragePosition = "inLine" | "above" | "below";

export interface RecordFact {
  readonly rule: "record";
  readonly point: SeriesPoint;
  readonly tone: Tone;
  readonly direction: Direction;
  readonly periods: number;
}

export interface StreakFact {
  readonly rule: "streak";
  readonly point: SeriesPoint;
  readonly tone: Tone;
  readonly side: StreakSide;
  readonly periods: number;
}

export interface WeekFact {
  readonly rule: "week";
  readonly point: SeriesPoint;
  readonly tone: Tone;
  readonly direction: Direction;
  readonly weeks: number;
}

export interface AverageFact {
  readonly rule: "average";
  readonly point: SeriesPoint;
  readonly tone: "neutral";
  readonly position: AveragePosition;
  readonly average: number;
  readonly periods: number;
}

export type Fact = RecordFact | StreakFact | WeekFact | AverageFact;

export function extentOf(fact: Fact): number {
  switch (fact.rule) {
    case "record":
    case "streak":
      return fact.periods;
    case "week":
      return fact.weeks;
    case "average":
      return 0;
  }
}
