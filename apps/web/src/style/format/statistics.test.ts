import { describe, expect, it } from "vitest";
import {
  STATISTIC_UNIT_LABELS,
  formatShortStatistic,
  formatStatistic,
  formatStatisticAverage,
  formatStatisticRange,
  type StatisticUnit,
} from "./statistics";

describe("formatStatistic", () => {
  it.each<[number, StatisticUnit, string, string]>([
    [100.84, "kilograms", "100.8 kg", "100.8"],
    [71.4, "score", "71", "71"],
    [25800, "seconds", "7 h 10 min", "7:10"],
    [2400, "seconds", "40 min", "0:40"],
    [8234.4, "steps", "8,234 steps", "8,234"],
    [6240, "metres", "6.2 km", "6.2"],
    [57.6, "beatsPerMinute", "58 bpm", "58"],
    [1, "drinks", "1 drink", "1"],
    [0.71, "drinks", "0.7 drinks", "0.7"],
    [2, "cups", "2 cups", "2"],
    [1500, "millilitres", "1.5 L", "1.5"],
    [1, "outings", "1 outing", "1"],
    [3.25, "outOfFive", "3.3 / 5", "3.3"],
    [9, "sets", "9 sets", "9"],
    [18, "pages", "18 pages", "18"],
    [6, "words", "6 words", "6"],
  ])("writes %d %s as %s, and %s in short", (value, unit, full, short) => {
    expect(formatStatistic(value, unit)).toBe(full);
    expect(formatShortStatistic(value, unit)).toBe(short);
    expect(STATISTIC_UNIT_LABELS[unit]).not.toBe("");
  });
});

describe("formatStatisticAverage", () => {
  it.each<[number, StatisticUnit, string]>([
    [71.43, "score", "71.4"],
    [58, "beatsPerMinute", "58 bpm"],
    [57.64, "beatsPerMinute", "57.6 bpm"],
    [25800, "seconds", "7 h 10 min"],
    [3.25, "outOfFive", "3.3 / 5"],
  ])("writes %d %s as %s", (value, unit, text) => {
    expect(formatStatisticAverage(value, unit)).toBe(text);
  });
});

describe("formatStatisticRange", () => {
  it.each<[number, number, StatisticUnit, string]>([
    [0, 1, "drinks", "0 to 1 drink"],
    [68, 81, "score", "68 to 81"],
    [100.2, 103.4, "kilograms", "100.2 to 103.4 kg"],
    [3, 4.25, "outOfFive", "3 to 4.3 / 5"],
    [800, 2400, "metres", "800 m to 2.4 km"],
    [600, 1200, "seconds", "10 min to 20 min"],
    [2, 2, "cups", "2 cups"],
  ])("from %d to %d %s is %s", (lowest, highest, unit, text) => {
    expect(formatStatisticRange(lowest, highest, unit)).toBe(text);
  });
});
