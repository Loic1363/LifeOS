import { describe, expect, it } from "vitest";
import { CAUSAL_OR_MEDICAL } from "../../../test/cautious-words.js";
import { periodOf, seriesWith } from "../../../test/statistics-series.js";
import type { DailySeries } from "./daily-values.js";
import {
  type BestDayMeasure,
  bestAndWorstDays,
  bestDaysOf,
  differenceInWords,
} from "./best-days.js";
import { STATISTIC_SERIES_KEYS } from "./statistic-series.js";
import { statisticsWordsOf } from "./statistics-words.js";

const WORDS = statisticsWordsOf("en");

function bestDaysFor(measure: BestDayMeasure, series: DailySeries) {
  return bestDaysOf(periodOf(series), measure, series, "en");
}

function repeated(counts: readonly (readonly [number, number])[]) {
  return counts.flatMap(([value, days]) =>
    Array.from({ length: days }, () => value),
  );
}

describe("bestAndWorstDays", () => {
  it("takes the top and the bottom quarter when every value is different", () => {
    const groups = bestAndWorstDays(
      Array.from({ length: 40 }, (_, day) => day),
    );

    expect(groups?.best.limit).toBe(30);
    expect(groups?.best.positions).toHaveLength(10);
    expect(groups?.worst.limit).toBe(9);
    expect(groups?.worst.positions).toHaveLength(10);
  });

  it("never parts days of the same value, and stays the nearest to a quarter", () => {
    const groups = bestAndWorstDays(
      repeated([
        [5, 8],
        [4, 40],
        [3, 30],
        [2, 22],
      ]),
    );

    expect(groups?.best.limit).toBe(5);
    expect(groups?.best.positions).toHaveLength(8);
    expect(groups?.worst.limit).toBe(2);
    expect(groups?.worst.positions).toHaveLength(22);
  });

  it("widens a group under five days", () => {
    const groups = bestAndWorstDays(
      repeated([
        [5, 4],
        [4, 10],
        [3, 10],
      ]),
    );

    expect(groups?.best.limit).toBe(4);
    expect(groups?.best.positions).toHaveLength(14);
  });

  it("gives nothing when the two groups would meet", () => {
    expect(bestAndWorstDays(repeated([[4, 30]]))).toBeNull();
    expect(
      bestAndWorstDays(
        repeated([
          [5, 2],
          [4, 30],
          [3, 2],
        ]),
      ),
    ).toBeNull();
  });
});

describe("bestDaysOf", () => {
  const DAYS = 40;
  const mood = Array.from({ length: DAYS }, (_, day) =>
    day % 2 === 0 ? 5 : 2,
  );
  const dayBefore = (best: number, worst: number) =>
    Array.from({ length: DAYS }, (_, day) => (day % 2 === 1 ? best : worst));
  const sameDay = (best: number, worst: number) =>
    mood.map((value, day) => (value === 5 ? best : worst) + (day % 3) / 10);

  it("reads habits on the day before and sleep on the night before", () => {
    const { series, sentence, state, best, worst } = bestDaysFor(
      "mood",
      seriesWith(DAYS, {
        mood,
        alcoholicDrinks: dayBefore(0, 3),
        sleepScore: sameDay(80, 60),
        energy: sameDay(4, 3),
      }),
    );
    const lineOf = (key: string) => series.find((line) => line.key === key);

    expect(state).toBe("enough");
    expect(best?.limit).toBe(5);
    expect(worst?.limit).toBe(2);
    expect(lineOf("alcoholicDrinks")).toMatchObject({
      momentText: "the day before",
      one: { average: 0, days: 19 },
      other: { average: 3, days: 20 },
      difference: { clear: true },
    });
    expect(lineOf("sleepScore")).toMatchObject({
      momentText: "the night before",
      one: { days: 20 },
    });
    expect(lineOf("energy")?.momentText).toBe("the same day");
    expect(sentence).toMatch(
      /^On days when your mood is 5 or more, against 2 or less: /,
    );
    expect(sentence).toContain(
      "fewer alcoholic drinks the day before (−3 drinks)",
    );
    expect(sentence).toContain("a higher sleep score the night before");
  });

  it("ranks every other series by its difference against its usual spread", () => {
    const { series } = bestDaysFor(
      "mood",
      seriesWith(DAYS, {
        mood,
        steps: dayBefore(9000, 8400).map(
          (steps, day) => steps + Math.floor(day / 10) * 1000,
        ),
        energy: sameDay(4, 2),
      }),
    );

    expect(series).toHaveLength(STATISTIC_SERIES_KEYS.length - 1);
    expect(series[0]?.key).toBe("energy");
    expect(series[1]?.key).toBe("steps");
    expect(series.at(-1)?.difference).toBeNull();
  });

  it("puts the series measured together with the sleep score last, out of the sentence", () => {
    const { series, sentence } = bestDaysFor(
      "sleepScore",
      seriesWith(DAYS, {
        sleepScore: mood.map((value) => value * 15),
        deepSleep: sameDay(6000, 3000),
        mood: sameDay(4, 3),
      }),
    );
    const together = series.filter((line) => line.measuredTogether);

    expect(together.map(({ key }) => key)).toContain("deepSleep");
    expect(together).toEqual(series.slice(-together.length));
    expect(series[0]).toMatchObject({
      key: "mood",
      momentText: "the following day",
    });
    expect(sentence).not.toContain("deep sleep");
  });

  it("says how many days are missing, and when the days are too alike", () => {
    const short = bestDaysFor(
      "mood",
      seriesWith(18, { mood: mood.slice(0, 18) }),
    );

    expect(short).toMatchObject({
      state: "tooFewDays",
      daysNeeded: 2,
      sentence:
        "Nothing is clear yet. Best and worst days need 20 days with a value: 2 more days.",
      series: [],
    });
    expect(
      bestDaysFor("mood", seriesWith(30, { mood: repeated([[4, 30]]) })),
    ).toMatchObject({ state: "tooAlike", sentence: WORDS.daysTooAlike });
    expect(bestDaysFor("mood", seriesWith(30)).state).toBe("noData");
  });

  it("says that nothing is clear when no series differs", () => {
    expect(bestDaysFor("mood", seriesWith(DAYS, { mood })).sentence).toBe(
      WORDS.noSeriesClear,
    );
  });
});

describe("the wording of the best days", () => {
  it("never gives a reason or advice", () => {
    const sentences = [
      WORDS.noSeriesClear,
      WORDS.daysTooAlike,
      WORDS.tooFewBestDays(20, 1),
      ...STATISTIC_SERIES_KEYS.flatMap((key) =>
        [-2, 2].map((value) =>
          differenceInWords(
            {
              key,
              momentText: "the day before",
              difference: { value, low: value, high: value, clear: true },
            },
            "en",
          ),
        ),
      ),
    ];

    expect(sentences.filter((text) => CAUSAL_OR_MEDICAL.test(text))).toEqual(
      [],
    );
  });
});
