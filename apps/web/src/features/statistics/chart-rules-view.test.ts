import {
  STATISTICS_CHART_TYPES,
  STATISTICS_SERIES,
  type StatisticsChartType,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  COUNTED_TWICE,
  FAR_FROM_ZERO,
  HOLDS_THE_PHASES,
  NOT_A_PART,
  OTHER_UNIT,
  misfitReason,
} from "./chart-rules-view";

type Case = readonly [
  StatisticsChartType,
  StatisticsSeriesKey,
  readonly StatisticsSeriesKey[],
  string | null,
];

const CASES: readonly Case[] = [
  ["lines", "weight", ["steps", "coffee"], null],
  ["lines", "mood", ["weight", "steps", "coffee", "water"], "4 series at most"],
  ["area", "weight", [], FAR_FROM_ZERO],
  ["area", "coffee", ["steps"], OTHER_UNIT],
  ["area", "energy", ["mood"], null],
  ["area", "bodyBattery", ["sleepScore", "stress"], "2 series at most"],
  ["bars", "restingHeartRate", [], FAR_FROM_ZERO],
  ["bars", "coffee", ["alcoholicDrinks"], OTHER_UNIT],
  ["bars", "steps", ["weight"], null],
  ["bars", "weight", ["weight"], FAR_FROM_ZERO],
  ["bars", "bodyBattery", ["sleepScore", "stress"], null],
  ["stackedBars", "steps", [], NOT_A_PART],
  ["stackedBars", "remSleep", ["deepSleep"], null],
  ["stackedBars", "deepSleep", ["sleepDuration"], COUNTED_TWICE],
  ["stackedBars", "sleepDuration", ["deepSleep"], HOLDS_THE_PHASES],
  ["stackedBars", "awakeTime", ["sleepDuration"], null],
  ["stackedBars", "sleepDuration", ["awakeTime"], null],
];

describe("misfitReason", () => {
  it.each(CASES)("for %s, %s beside %j: %s", (type, key, chosen, reason) => {
    expect(misfitReason(type, key, chosen)).toBe(reason);
  });

  it("gives a reason to every series that cannot be chosen first, and leaves one to choose", () => {
    for (const type of STATISTICS_CHART_TYPES) {
      const free = STATISTICS_SERIES.filter(
        (key) => misfitReason(type, key, []) === null,
      );

      expect(free.length, type).toBeGreaterThan(1);
    }
    expect(
      STATISTICS_SERIES.filter(
        (key) => misfitReason("lines", key, []) !== null,
      ),
    ).toEqual([]);
  });
});
