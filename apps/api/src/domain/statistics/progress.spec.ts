import { describe, expect, it } from "vitest";
import { CAUSAL_OR_MEDICAL } from "../../../test/cautious-words.js";
import {
  TUESDAY_15_DECEMBER,
  seriesWith,
} from "../../../test/statistics-series.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import type { DailySeries } from "./daily-values.js";
import { type Progress, progressOf, verdictOf } from "./progress.js";
import {
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import { periodEndingOn } from "./statistics-period.js";
import { statisticsWordsOf } from "./statistics-words.js";

const DAYS = 60;
const PERIOD = periodEndingOn(TUESDAY_15_DECEMBER, DAYS);

function fromTo(first: number, last: number, days = DAYS) {
  return Array.from(
    { length: days },
    (_, day) => (day < days / 2 ? first : last) + (day % 2) / 10,
  );
}

function progress(series: DailySeries, goals = EMPTY_GOALS): Progress {
  return progressOf(PERIOD, series, goals, "en");
}

function lineOf({ areas }: Progress, key: StatisticSeriesKey) {
  return areas.flatMap(({ series }) => series).find((line) => line.key === key);
}

describe("progressOf", () => {
  it("compares the first fourteen days with the last fourteen", () => {
    const weight = lineOf(
      progress(
        seriesWith(DAYS, {
          weight: Array.from({ length: DAYS }, (_, day) => 100 - day / 10),
        }),
      ),
      "weight",
    );

    expect(weight?.other.average).toBeCloseTo(99.35);
    expect(weight?.one.average).toBeCloseTo(94.75);
    expect(weight?.difference?.value).toBeCloseTo(-4.6);
    expect(weight).toMatchObject({
      one: { days: 14 },
      other: { days: 14 },
      verdict: "better",
    });
  });

  it("needs seven values on each side", () => {
    const everyFew = (gap: number) =>
      Array.from({ length: DAYS }, (_, day) => (day % gap === 0 ? 3 : null));
    const answer = progress(
      seriesWith(DAYS, { mood: everyFew(2), energy: everyFew(3) }),
    );

    expect(lineOf(answer, "mood")?.difference).not.toBeNull();
    expect(lineOf(answer, "energy")).toMatchObject({
      difference: null,
      verdict: "tooFewDays",
    });
  });

  it("waits until the start is 28 days away", () => {
    const at = (days: number) =>
      progressOf(
        periodEndingOn(TUESDAY_15_DECEMBER, days),
        seriesWith(days, { mood: fromTo(3, 4, days) }),
        EMPTY_GOALS,
        "en",
      );

    expect(at(20)).toMatchObject({
      state: "tooFewDays",
      daysRemaining: 9,
      sentence: statisticsWordsOf("en").progressTooEarly(14, 9),
      areas: [],
    });
    expect(at(28).daysRemaining).toBe(1);
    expect(at(29)).toMatchObject({ state: "enough", daysRemaining: 0 });
  });

  it("groups by area, improvements first, and names the clearest", () => {
    const answer = progress(
      seriesWith(DAYS, {
        steps: fromTo(8000, 6000),
        sleepScore: fromTo(60, 72),
        awakeTime: fromTo(1200, 2400),
        restingHeartRate: fromTo(58, 54),
      }),
    );
    const areas = answer.areas.map(({ area }) => area);

    expect(areas.slice(0, 2).sort()).toEqual(["heart", "sleep"]);
    expect(areas).toHaveLength(9);
    expect(
      answer.areas
        .find(({ area }) => area === "sleep")
        ?.series.slice(0, 2)
        .map(({ key, verdict }) => [key, verdict]),
    ).toEqual([
      ["sleepScore", "better"],
      ["awakeTime", "worse"],
    ]);
    expect(answer.sentence).toMatch(/^Better since 17 Oct: /);
    expect(answer.sentence).toContain("a higher sleep score (+12 points)");
    expect(answer.sentence).toContain("a lower resting heart rate (−4 bpm)");
    expect(answer.sentence).not.toContain("steps");
  });

  it("lets a goal choose the direction", () => {
    const series = seriesWith(DAYS, {
      weight: fromTo(80, 84),
      outings: fromTo(0, 1),
    });
    const goals = { ...EMPTY_GOALS, targetWeightKg: 88, weeklyOutings: 2 };

    expect(lineOf(progress(series), "weight")?.verdict).toBe("worse");
    expect(lineOf(progress(series), "outings")?.verdict).toBe("changed");
    expect(lineOf(progress(series, goals), "weight")?.verdict).toBe("better");
    expect(lineOf(progress(series, goals), "outings")?.verdict).toBe("better");
  });

  it("says it when nothing is clearly better, and when there is no data", () => {
    expect(progress(seriesWith(DAYS, { mood: fromTo(4, 2) })).sentence).toBe(
      "Nothing is clearly better since 17 Oct.",
    );
    expect(progress(seriesWith(DAYS)).state).toBe("noData");
  });

  it("gives the year of a start in another year", () => {
    expect(
      progressOf(
        periodEndingOn(TUESDAY_15_DECEMBER, 400),
        seriesWith(400, { mood: fromTo(4, 2, 400) }),
        EMPTY_GOALS,
        "en",
      ).sentence,
    ).toBe("Nothing is clearly better since 11 Nov 2025.");
  });
});

describe("verdictOf", () => {
  const change = (value: number, low: number, high: number) => ({
    value,
    low,
    high,
    clear: low > 0 || high < 0,
  });

  it("follows the better direction, and takes no side without one", () => {
    expect(verdictOf(change(2, 1, 3), "high")).toBe("better");
    expect(verdictOf(change(2, 1, 3), "low")).toBe("worse");
    expect(verdictOf(change(-2, -3, -1), "low")).toBe("better");
    expect(verdictOf(change(2, 1, 3), null)).toBe("changed");
  });

  it("is uncertain across zero, and unchanged without any change", () => {
    expect(verdictOf(change(2, -1, 3), "high")).toBe("uncertain");
    expect(verdictOf(change(0, 0, 0), "high")).toBe("unchanged");
    expect(verdictOf(null, "high")).toBe("tooFewDays");
  });
});

describe("the wording of the progress", () => {
  it("never gives a reason or advice", () => {
    const sentences = [
      statisticsWordsOf("en").progressTooEarly(14, 1),
      ...STATISTIC_SERIES_KEYS.flatMap((key) => [
        progress(seriesWith(DAYS, { [key]: fromTo(3, 5) })).sentence,
        progress(seriesWith(DAYS, { [key]: fromTo(5, 3) })).sentence,
      ]),
    ];

    expect(sentences.filter((text) => CAUSAL_OR_MEDICAL.test(text))).toEqual(
      [],
    );
  });
});
