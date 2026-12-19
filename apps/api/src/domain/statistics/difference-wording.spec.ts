import { describe, expect, it } from "vitest";
import { differenceTexts, sideAtMoment } from "./difference-wording.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import { statisticsWordsOf } from "./statistics-words.js";

describe("differenceTexts", () => {
  it.each<
    [StatisticSeriesKey, readonly [number, number, number], string, string]
  >([
    ["sleepScore", [-9.2, -12.4, -6.1], "−9 points", "−12 to −6 points"],
    ["sleepScore", [1, 0.6, 3], "+1 point", "+1 to +3 points"],
    ["sleepScore", [-4, -7, -1], "−4 points", "−7 to −1 points"],
    ["awakeTime", [-240, -360, -120], "−4 min", "−6 to −2 min"],
    ["sleepScore", [2.2, 0.3, 4.1], "+2.2 points", "+0.3 to +4.1 points"],
    ["sleepDuration", [2520, 1200, 3900], "+42 min", "+20 min to +1 h 5 min"],
    ["sleepDuration", [-7200, -7500, 60], "−2 h", "−2 h 5 min to +1 min"],
    ["mood", [-1.13, -1.5, -0.7], "−1.1 on 5", "−1.5 to −0.7 on 5"],
    ["weight", [-3.12, -3.4, -2.8], "−3.1 kg", "−3.4 to −2.8 kg"],
    ["steps", [1204, 310, 2100], "+1,204 steps", "+310 to +2,100 steps"],
    ["runningDistance", [2400, 900, 4000], "+2.4 km", "+0.9 to +4 km"],
    ["restingHeartRate", [3.4, 1.8, 5], "+3 bpm", "+2 to +5 bpm"],
    ["alcoholicDrinks", [1, 0.5, 1.6], "+1 drink", "+0.5 to +1.6 drinks"],
    ["coffee", [0.04, -0.3, 0.4], "+0.04 cups", "−0.3 to +0.4 cups"],
    ["water", [0, -200, 300], "0 L", "−0.2 to +0.3 L"],
  ])("writes a %s of %j as %s", (key, [value, low, high], text, interval) => {
    expect(differenceTexts(key, { value, low, high }, "en")).toEqual({
      text,
      intervalText: interval,
    });
  });
});

describe("sideAtMoment", () => {
  it("says the night only once", () => {
    expect(
      sideAtMoment("awakeTime", { value: -240 }, "the night before", "en"),
    ).toBe("less time awake the night before");
    expect(sideAtMoment("energy", { value: 1 }, "the next day", "en")).toBe(
      "more energy the next day",
    );
  });
});

describe("listed", () => {
  it("joins names as in a sentence", () => {
    expect(statisticsWordsOf("en").listed([])).toBe("");
    expect(statisticsWordsOf("en").listed(["a"])).toBe("a");
    expect(statisticsWordsOf("en").listed(["a", "b", "c"])).toBe("a, b and c");
  });
});
