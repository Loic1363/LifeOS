import { describe, expect, it } from "vitest";
import { CAUSAL_OR_MEDICAL } from "../../../test/cautious-words.js";
import {
  drinksLoweringTheNextNight,
  periodOf,
  seriesWith,
} from "../../../test/statistics-series.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import type { DailySeries } from "./daily-values.js";
import { habitNotReady, driversOf, habitSentence } from "./drivers.js";
import { HABIT_KEYS } from "./habits.js";
import {
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import { statisticsWordsOf } from "./statistics-words.js";

const DAYS = 90;
const HOUR = 3600;

function driversFor(measure: StatisticSeriesKey, series: DailySeries) {
  return driversOf(periodOf(series), measure, series, EMPTY_GOALS, "en");
}

function everyFew(days: number, yes: number, no: number, gap = 3) {
  return Array.from({ length: days }, (_, day) => (day % gap === 0 ? yes : no));
}

function dayAfterEvery(days: number, gap: number, after: number, no: number) {
  return Array.from({ length: days }, (_, day) =>
    (day - 1) % gap === 0 ? after : no,
  );
}

describe("driversOf", () => {
  it("compares a habit of the day with the following night", () => {
    const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);
    const { habits, state } = driversFor(
      "sleepScore",
      seriesWith(DAYS, { alcoholicDrinks: drinks, sleepScore }),
    );
    const [first, second] = habits;

    expect(state).toBe("enough");
    expect(first?.habit).toBe("severalAlcoholicDrinks");
    expect(first?.difference?.clear).toBe(true);
    expect(first?.difference?.value).toBeLessThan(-14);
    expect((first?.one.days ?? 0) + (first?.other.days ?? 0)).toBe(DAYS - 1);
    expect(second?.habit).toBe("anyAlcoholicDrink");
  });

  it("compares a short night with the day that follows it", () => {
    const shortNight = driversFor(
      "energy",
      seriesWith(30, {
        sleepDuration: everyFew(30, 5 * HOUR, 8 * HOUR),
        energy: everyFew(30, 2, 4),
      }),
    ).habits.find(({ habit }) => habit === "shortNight");

    expect(shortNight).toMatchObject({
      one: { average: 2, days: 10 },
      other: { average: 4, days: 20 },
      difference: { clear: true },
    });
    expect(shortNight?.difference?.value).toBeCloseTo(-2, 0);
  });

  it("skips the habits measured together with the measure", () => {
    const { habits, skipped } = driversFor("steps", seriesWith(DAYS));

    expect(skipped).toEqual(["manySteps", "run"]);
    expect(habits.map(({ habit }) => habit)).not.toContain("run");
    expect(habits).toHaveLength(HABIT_KEYS.length - 2);
  });

  it("names the clearest favourable and unfavourable habits", () => {
    const mood = Array.from(
      { length: 60 },
      (_, day) =>
        3 + ((day - 1) % 4 === 0 ? 1 : 0) - ((day - 1) % 5 === 0 ? 1 : 0),
    );
    const { sentence } = driversFor(
      "mood",
      seriesWith(60, {
        mood,
        runningDistance: everyFew(60, 5000, 0, 4),
        coffee: everyFew(60, 3, 1, 5),
      }),
    );

    expect(sentence).toBe(
      "Favorable: a run goes with a better mood the next day (+1 on 5). Unfavorable: 2 or more coffees go with a lower mood the next day (−1 on 5).",
    );
  });

  it("calls a lower value favourable when lower is better", () => {
    const { sentence } = driversFor(
      "restingHeartRate",
      seriesWith(40, {
        restingHeartRate: dayAfterEvery(40, 4, 50, 55),
        gymSets: everyFew(40, 12, 0, 4),
      }),
    );

    expect(sentence).toBe(
      "Favorable: a gym session goes with a lower resting heart rate the next day (−5 bpm).",
    );
  });

  it("takes no side for a measure without a better direction", () => {
    const { sentence } = driversFor(
      "water",
      seriesWith(40, {
        water: dayAfterEvery(40, 4, 2500, 1500),
        gymSets: everyFew(40, 12, 0, 4),
      }),
    );

    expect(sentence).toBe(
      "Clearest: a gym session goes with more water the next day (+1 L).",
    );
  });

  it("says that nothing is clear when every interval crosses zero", () => {
    const { sentence, habits } = driversFor(
      "mood",
      seriesWith(40, {
        mood: everyFew(40, 4, 2, 2),
        coffee: everyFew(40, 3, 1),
      }),
    );

    expect(habits[0]?.difference?.clear).toBe(false);
    expect(sentence).toBe(statisticsWordsOf("en").noHabitClear);
  });

  it("counts the days it has while there are too few, and knows when there is nothing", () => {
    const short = driversFor(
      "sleepScore",
      seriesWith(8, {
        sleepScore: everyFew(8, 70, 60),
        coffee: everyFew(8, 3, 1),
      }),
    );
    const coffee = short.habits.find(({ habit }) => habit === "severalCoffees");

    expect(short.state).toBe("tooFewDays");
    expect(short.sentence).toBe(habitNotReady("en"));
    expect(coffee).toMatchObject({
      one: { days: 3 },
      other: { days: 4 },
      difference: null,
    });
    expect(driversFor("sleepScore", seriesWith(8)).state).toBe("noData");
  });
});

describe("the wording of a habit", () => {
  const habitSentences = HABIT_KEYS.flatMap((habit) =>
    STATISTIC_SERIES_KEYS.flatMap((measure) =>
      [-2, 2].map((value) =>
        habitSentence(
          measure,
          {
            habit,
            difference: { value, low: value, high: value, clear: true },
          },
          "en",
        ),
      ),
    ),
  );

  it("says that it goes with a value, and never gives a reason or advice", () => {
    expect(
      [
        statisticsWordsOf("en").noHabitClear,
        habitNotReady("en"),
        ...habitSentences,
      ].filter((text) => CAUSAL_OR_MEDICAL.test(text)),
    ).toEqual([]);
    expect(habitSentences.every((text) => /\bgo(es)? with\b/.test(text))).toBe(
      true,
    );
  });
});
