import type { StreakFact, StreakSide } from "./fact.js";
import {
  AVERAGE_PERIODS,
  IN_LINE_SHARE,
  STREAK_MINIMUM_PERIODS,
} from "./insight-thresholds.js";
import { type Metric, type Tone, toneOf } from "./metric.js";
import {
  type Series,
  averageOf,
  latestValues,
  pointInProgress,
  settledPoints,
} from "./series.js";

export type Sides = readonly (StreakSide | null)[];

export interface Run {
  readonly side: StreakSide;
  readonly length: number;
}

export function sideOfAverage(
  value: number,
  average: number,
): StreakSide | null {
  if (Math.abs(value - average) <= Math.abs(average) * IN_LINE_SHARE) {
    return null;
  }
  return value > average ? "above" : "below";
}

export function sidesOfAverage(settled: Series): Sides {
  const average = averageOf(latestValues(settled, AVERAGE_PERIODS));
  return settled.map((point) =>
    average === null ? null : sideOfAverage(point.value, average),
  );
}

export function latestRun(sides: Sides): Run | null {
  const side = sides.at(-1);
  if (side === undefined || side === null) {
    return null;
  }
  let length = 1;
  for (let index = sides.length - 2; index >= 0; index -= 1) {
    if (sides[index] !== side) {
      break;
    }
    length += 1;
  }
  return { side, length };
}

export function streakTone(metric: Metric, side: StreakSide): Tone {
  switch (side) {
    case "above":
      return toneOf(metric.polarity, "high");
    case "below":
      return toneOf(metric.polarity, "low");
    case "onPlan":
      return "good";
    case "behindPlan":
      return "bad";
  }
}

function growingSide(series: Series, settled: Series): StreakSide | null {
  const growing = pointInProgress(series);
  const average = averageOf(latestValues(settled, AVERAGE_PERIODS));
  return growing !== null &&
    average !== null &&
    sideOfAverage(growing.value, average) === "above"
    ? "above"
    : null;
}

export function streakFacts(
  series: Series,
  metric: Metric,
  givenSides?: Sides,
): readonly StreakFact[] {
  const settled = settledPoints(series);
  const run = latestRun(givenSides ?? sidesOfAverage(settled));
  const last = settled.at(-1);
  if (run === null || last === undefined) {
    return [];
  }
  const growing =
    givenSides === undefined ? growingSide(series, settled) : null;
  if (growing !== null && run.side !== growing) {
    return [];
  }
  const periods = run.length + (growing === null ? 0 : 1);
  const point = growing === null ? last : (pointInProgress(series) ?? last);
  return periods < STREAK_MINIMUM_PERIODS
    ? []
    : [
        {
          rule: "streak",
          point,
          tone: streakTone(metric, run.side),
          side: run.side,
          periods,
        },
      ];
}
