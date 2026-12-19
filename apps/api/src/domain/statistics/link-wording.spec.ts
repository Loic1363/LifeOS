import { describe, expect, it } from "vitest";
import { testLink } from "../../../test/statistics-series.js";
import { linkSentence, linkText } from "./link-wording.js";
import { statisticsWordsOf } from "./statistics-words.js";
import type { StatisticSeriesKey } from "./statistic-series.js";

describe("the words of a link", () => {
  it("say the two series and the direction", () => {
    expect(linkText(testLink(), "en")).toBe(
      "More alcoholic drinks go with a lower sleep score",
    );
    expect(
      linkText(
        testLink({
          first: "sleepDuration",
          second: "energy",
          direction: "together",
        }),
        "en",
      ),
    ).toBe("A longer night goes with more energy");
  });

  it("add the period and the delay in a sentence, from either side", () => {
    expect(linkSentence(testLink(), "over the last 90 days", "en")).toBe(
      "Over the last 90 days, more alcoholic drinks go with a lower sleep score the next night.",
    );
    expect(linkSentence(testLink(), "over the last 90 days", "en", "low")).toBe(
      "Over the last 90 days, fewer alcoholic drinks go with a higher sleep score the next night.",
    );
  });
});

describe("the words of a value", () => {
  it.each<[StatisticSeriesKey, number, string]>([
    ["weight", 100.84, "weight 100.8 kg"],
    ["sleepScore", 71.4, "sleep score 71"],
    ["sleepDuration", 25800, "7 h 10 min of sleep"],
    ["deepSleep", 4800, "1 h 20 min of deep sleep"],
    ["lightSleep", 14400, "4 h of light sleep"],
    ["remSleep", 6120, "1 h 42 min of REM sleep"],
    ["awakeTime", 600, "10 min awake"],
    ["awakeTime", 0, "no time awake"],
    ["steps", 8200, "8,200 steps"],
    ["runningDistance", 6240, "6.2 km of running"],
    ["runningDistance", 0, "no running"],
    ["restingHeartRate", 58, "resting heart rate 58 bpm"],
    ["stress", 35, "stress 35"],
    ["bodyBattery", 80, "Body Battery 80"],
    ["alcoholicDrinks", 1, "1 alcoholic drink"],
    ["alcoholicDrinks", 0, "no alcoholic drinks"],
    ["coffee", 2, "2 coffees"],
    ["water", 1500, "1.5 L of water"],
    ["outings", 2, "2 outings"],
    ["mood", 4, "mood 4 of 5"],
    ["energy", 3.25, "energy 3.3 of 5"],
    ["gymSets", 9, "9 gym sets"],
    ["englishTime", 2400, "40 min of English"],
    ["pagesRead", 18, "18 pages read"],
    ["newWords", 1, "1 new word"],
  ])("read %s %d as %s", (key, value, text) => {
    expect(statisticsWordsOf("en").series[key].readingOf(value)).toBe(text);
  });
});
