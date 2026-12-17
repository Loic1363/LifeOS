import { describe, expect, it } from "vitest";
import { type ChartType, chartSeriesProblem } from "./chart-rules.js";
import type { StatisticSeriesKey } from "./statistic-series.js";

type Combination = readonly [ChartType, readonly StatisticSeriesKey[]];
type Refusal = readonly [...Combination, string];

const ACCEPTED: readonly Combination[] = [
  ["lines", ["weight"]],
  ["lines", ["weight", "steps", "sleepScore", "coffee"]],
  ["lines", ["deepSleep", "sleepDuration"]],
  ["area", ["steps"]],
  ["area", ["sleepDuration", "englishTime"]],
  ["area", ["mood", "energy"]],
  ["bars", ["alcoholicDrinks"]],
  ["bars", ["sleepScore", "stress", "bodyBattery"]],
  ["bars", ["deepSleep", "lightSleep", "remSleep", "awakeTime"]],
  ["stackedBars", ["deepSleep", "lightSleep", "remSleep", "awakeTime"]],
  ["stackedBars", ["deepSleep", "remSleep"]],
  ["stackedBars", ["sleepDuration", "awakeTime"]],
];

const REFUSED: readonly Refusal[] = [
  ["lines", [], "between 1 and 4 series for lines"],
  [
    "lines",
    ["weight", "steps", "sleepScore", "coffee", "water"],
    "between 1 and 4 series for lines",
  ],
  ["lines", ["weight", "weight"], "name each series once"],
  ["area", [], "between 1 and 2 series for an area chart"],
  [
    "area",
    ["sleepScore", "stress", "bodyBattery"],
    "between 1 and 2 series for an area chart",
  ],
  ["area", ["weight"], "never comes near zero for an area chart"],
  ["area", ["restingHeartRate"], "never comes near zero for an area chart"],
  ["area", ["steps", "coffee"], "share one unit for an area chart"],
  ["bars", [], "between 1 and 4 series for bars"],
  ["bars", ["weight"], "never comes near zero for bars"],
  ["bars", ["restingHeartRate"], "never comes near zero for bars"],
  ["bars", ["alcoholicDrinks", "coffee"], "share one unit for bars"],
  ["bars", ["coffee", "water"], "share one unit for bars"],
  ["stackedBars", ["deepSleep"], "between 2 and 4 series for stacked bars"],
  ["stackedBars", ["sleepDuration", "deepSleep"], "parts of one whole"],
  ["stackedBars", ["deepSleep", "englishTime"], "parts of one whole"],
  ["stackedBars", ["sleepScore", "stress"], "parts of one whole"],
  ["stackedBars", ["mood", "energy"], "parts of one whole"],
  ["stackedBars", ["steps", "coffee"], "parts of one whole"],
  ["stackedBars", ["remSleep", "remSleep"], "name each series once"],
];

describe("chartSeriesProblem", () => {
  it.each(ACCEPTED)("lets %s draw %j", (type, series) => {
    expect(chartSeriesProblem(type, series)).toBeNull();
  });

  it.each(REFUSED)("refuses %s of %j: %s", (type, series, reason) => {
    expect(chartSeriesProblem(type, series)).toContain(reason);
  });

  it("points to lines when a unit or a scale does not fit", () => {
    expect(chartSeriesProblem("bars", ["steps", "coffee"])).toContain("lines");
    expect(chartSeriesProblem("area", ["weight"])).toContain("lines");
  });
});
