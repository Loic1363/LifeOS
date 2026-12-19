import {
  STATISTICS_CHART_TYPES,
  STATISTICS_SERIES,
  type StatisticsChartType,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { misfitReason } from "./chart-rules-view";
import { englishWording } from "../../style";

type Case = readonly [
  StatisticsChartType,
  StatisticsSeriesKey,
  readonly StatisticsSeriesKey[],
  string | null,
];

const CASES: readonly Case[] = [
  ["lines", "weight", ["steps", "coffee"], null],
  ["lines", "mood", ["weight", "steps", "coffee", "water"], "4 series at most"],
  ["area", "weight", [], "Never near zero: use Lines"],
  ["area", "coffee", ["steps"], "Another unit: use Lines"],
  ["area", "energy", ["mood"], null],
  ["area", "bodyBattery", ["sleepScore", "stress"], "2 series at most"],
  ["bars", "restingHeartRate", [], "Never near zero: use Lines"],
  ["bars", "coffee", ["alcoholicDrinks"], "Another unit: use Lines"],
  ["bars", "steps", ["weight"], null],
  ["bars", "weight", ["weight"], "Never near zero: use Lines"],
  ["bars", "bodyBattery", ["sleepScore", "stress"], null],
  ["stackedBars", "steps", [], "Not part of a whole: use Lines or Bars"],
  ["stackedBars", "remSleep", ["deepSleep"], null],
  [
    "stackedBars",
    "deepSleep",
    ["sleepDuration"],
    "Already counted in Sleep duration",
  ],
  ["stackedBars", "sleepDuration", ["deepSleep"], "Already holds the phases"],
  ["stackedBars", "awakeTime", ["sleepDuration"], null],
  ["stackedBars", "sleepDuration", ["awakeTime"], null],
];

describe("misfitReason", () => {
  it.each(CASES)("for %s, %s beside %j: %s", (type, key, chosen, reason) => {
    expect(misfitReason(type, key, chosen, englishWording)).toBe(reason);
  });

  it("gives a reason to every series that cannot be chosen first, and leaves one to choose", () => {
    for (const type of STATISTICS_CHART_TYPES) {
      const free = STATISTICS_SERIES.filter(
        (key) => misfitReason(type, key, [], englishWording) === null,
      );

      expect(free.length, type).toBeGreaterThan(1);
    }
    expect(
      STATISTICS_SERIES.filter(
        (key) => misfitReason("lines", key, [], englishWording) !== null,
      ),
    ).toEqual([]);
  });
});
