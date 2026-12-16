import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
} from "./statistic-series.js";

export const CHART_TYPES = ["lines", "area", "bars", "stackedBars"] as const;

export type ChartType = (typeof CHART_TYPES)[number];

export interface SeriesCount {
  readonly fewest: number;
  readonly most: number;
}

export const CHART_SERIES_COUNTS: Readonly<Record<ChartType, SeriesCount>> = {
  lines: { fewest: 1, most: 4 },
  area: { fewest: 1, most: 2 },
  bars: { fewest: 1, most: 4 },
  stackedBars: { fewest: 2, most: 4 },
};

export const SERIES_FAR_FROM_ZERO: readonly StatisticSeriesKey[] = [
  "weight",
  "restingHeartRate",
];

export const STACKABLE_SERIES: readonly (readonly StatisticSeriesKey[])[] = [
  ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
  ["sleepDuration", "awakeTime"],
];

const TYPE_NAMES: Readonly<Record<ChartType, string>> = {
  lines: "lines",
  area: "an area chart",
  bars: "bars",
  stackedBars: "stacked bars",
};

function countProblem(type: ChartType, count: number): string | null {
  const { fewest, most } = CHART_SERIES_COUNTS[type];
  return count < fewest || count > most
    ? `must hold between ${String(fewest)} and ${String(most)} series for ${TYPE_NAMES[type]}`
    : null;
}

function fromZeroProblem(
  type: ChartType,
  series: readonly StatisticSeriesKey[],
): string | null {
  if (series.some((key) => SERIES_FAR_FROM_ZERO.includes(key))) {
    return `must not hold a series that never comes near zero for ${TYPE_NAMES[type]}: lines show it`;
  }
  const units = new Set(series.map((key) => STATISTIC_SERIES[key].unit));
  return units.size > 1
    ? `must share one unit for ${TYPE_NAMES[type]}: lines show different units`
    : null;
}

function stackProblem(series: readonly StatisticSeriesKey[]): string | null {
  return STACKABLE_SERIES.some((stack) =>
    series.every((key) => stack.includes(key)),
  )
    ? null
    : "must be parts of one whole for stacked bars, such as the sleep phases";
}

export function chartSeriesProblem(
  type: ChartType,
  series: readonly StatisticSeriesKey[],
): string | null {
  if (new Set(series).size !== series.length) {
    return "must name each series once";
  }
  const wrongCount = countProblem(type, series.length);
  if (wrongCount !== null || type === "lines") {
    return wrongCount;
  }
  return type === "stackedBars"
    ? stackProblem(series)
    : fromZeroProblem(type, series);
}
