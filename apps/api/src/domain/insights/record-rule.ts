import type { RecordFact } from "./fact.js";
import {
  RECORD_MINIMUM_PERIODS,
  RECORD_MINIMUM_WEEKS,
} from "./insight-thresholds.js";
import { type Direction, type Metric, toneOf } from "./metric.js";
import { type Series, pointInProgress, settledPoints } from "./series.js";

const DIRECTIONS: readonly Direction[] = ["high", "low"];

function atLeastAsExtreme(
  earlier: number,
  latest: number,
  direction: Direction,
): boolean {
  return direction === "high" ? earlier >= latest : earlier <= latest;
}

export function recordSpan(
  values: readonly number[],
  direction: Direction,
): number {
  const latest = values.at(-1);
  if (latest === undefined) {
    return 0;
  }
  let span = 1;
  for (let index = values.length - 2; index >= 0; index -= 1) {
    const earlier = values[index];
    if (earlier === undefined || atLeastAsExtreme(earlier, latest, direction)) {
      break;
    }
    span += 1;
  }
  return span;
}

export function recordMinimum(metric: Metric): number {
  return metric.period === "week"
    ? RECORD_MINIMUM_WEEKS
    : RECORD_MINIMUM_PERIODS;
}

function recordOf(
  points: Series,
  metric: Metric,
  direction: Direction,
): readonly RecordFact[] {
  const point = points.at(-1);
  const periods = recordSpan(
    points.map((each) => each.value),
    direction,
  );
  return point === undefined || periods < recordMinimum(metric)
    ? []
    : [
        {
          rule: "record",
          point,
          tone: toneOf(metric.polarity, direction),
          direction,
          periods,
        },
      ];
}

export function recordFacts(
  series: Series,
  metric: Metric,
): readonly RecordFact[] {
  const settled = settledPoints(series);
  return [
    ...(pointInProgress(series) === null
      ? []
      : recordOf(series, metric, "high")),
    ...DIRECTIONS.flatMap((direction) => recordOf(settled, metric, direction)),
  ];
}
