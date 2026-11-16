import type { AverageFact, AveragePosition } from "./fact.js";
import { AVERAGE_PERIODS, IN_LINE_SHARE } from "./insight-thresholds.js";
import {
  type Series,
  averageOf,
  latestValues,
  settledPoints,
} from "./series.js";

export function positionAgainst(
  value: number,
  average: number,
): AveragePosition {
  if (Math.abs(value - average) <= Math.abs(average) * IN_LINE_SHARE) {
    return "inLine";
  }
  return value > average ? "above" : "below";
}

export function averageFacts(series: Series): readonly AverageFact[] {
  const settled = settledPoints(series);
  const point = settled.at(-1);
  const values = latestValues(settled, AVERAGE_PERIODS);
  const average = averageOf(values);
  return point === undefined || average === null
    ? []
    : [
        {
          rule: "average",
          point,
          tone: "neutral",
          position: positionAgainst(point.value, average),
          average,
          periods: values.length,
        },
      ];
}
