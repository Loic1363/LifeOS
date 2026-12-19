import { describe, expect, it } from "vitest";
import { CAUSAL_OR_MEDICAL } from "../../../test/cautious-words.js";
import { periodOf, seriesWith } from "../../../test/statistics-series.js";
import { aftermathOf, baselinePositions, positionsAfter } from "./aftermath.js";
import type { DailySeries } from "./daily-values.js";
import type { HabitKey } from "./habits.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import { statisticsWordsOf } from "./statistics-words.js";

const moments = statisticsWordsOf("en");
const DAY_MOMENTS = moments.dayMoments.map(({ text }) => text);
const NIGHT_MOMENTS = moments.nightMoments.map(({ text }) => text);

function aftermathFor(
  trigger: HabitKey,
  outcomes: readonly StatisticSeriesKey[],
  series: DailySeries,
) {
  return aftermathOf(periodOf(series), trigger, outcomes, series, "en");
}

const TRIGGERS = 8;
const GAP = 8;
const FIRST_TRIGGER = 4;
const DAYS = TRIGGERS * GAP;

const drinks = Array.from({ length: DAYS }, (_, day) =>
  day % GAP === FIRST_TRIGGER ? 4 : 0,
);

function afterDrinks(usual: number, changes: readonly number[], waitDays = 0) {
  return Array.from({ length: DAYS }, (_, day) => {
    const since = (day - FIRST_TRIGGER - waitDays + DAYS) % GAP;
    const isBeforeAny = day < FIRST_TRIGGER + waitDays;
    return usual + (isBeforeAny ? 0 : (changes[since] ?? 0));
  });
}

describe("positionsAfter", () => {
  const trigger = [false, true, false, false, true, true, false, null, false];

  it("counts the days from the last trigger before them", () => {
    expect(positionsAfter(trigger, 0)).toEqual([1, 4, 5]);
    expect(positionsAfter(trigger, 1)).toEqual([2, 6]);
    expect(positionsAfter(trigger, 2)).toEqual([3]);
    expect(positionsAfter(trigger, 3)).toEqual([]);
  });
});

describe("baselinePositions", () => {
  it("keeps days without the trigger on the day and on the three before", () => {
    const calm = Array.from({ length: 6 }, () => false);

    expect(baselinePositions([true, ...calm])).toEqual([4, 5, 6]);
    expect(baselinePositions([...calm, true])).toEqual([3, 4, 5]);
    expect(baselinePositions([null, ...calm])).toEqual([4, 5, 6]);
    expect(baselinePositions([false, false, false])).toEqual([]);
  });
});

describe("aftermathOf", () => {
  it("follows the effect from the trigger day to the third day", () => {
    const { rows, triggerDays, state } = aftermathFor(
      "severalAlcoholicDrinks",
      ["energy"],
      seriesWith(DAYS, {
        alcoholicDrinks: drinks,
        energy: afterDrinks(4, [0, -2, -1]),
      }),
    );
    const [row] = rows;

    expect(state).toBe("enough");
    expect(triggerDays).toBe(TRIGGERS);
    expect(row?.baseline).toEqual({ average: 4, days: 29 });
    expect(row?.cells.map(({ momentText }) => momentText)).toEqual([
      ...DAY_MOMENTS,
    ]);
    expect(
      row?.cells.map(({ after, difference }) => [
        after.days,
        Math.round((difference?.value ?? 0) * 10) / 10 + 0,
        difference?.clear,
      ]),
    ).toEqual([
      [8, 0, false],
      [8, -2, true],
      [8, -1, true],
      [8, 0, false],
    ]);
  });

  it("reads the night that follows the trigger in the first column", () => {
    const [row] = aftermathFor(
      "severalAlcoholicDrinks",
      ["sleepScore"],
      seriesWith(DAYS, {
        alcoholicDrinks: drinks,
        sleepScore: afterDrinks(75, [-20, -5], 1),
      }),
    ).rows;

    expect(row?.cells.map(({ momentText }) => momentText)).toEqual([
      ...NIGHT_MOMENTS,
    ]);
    expect(
      row?.cells.map(
        ({ difference }) => Math.round(difference?.value ?? 0) + 0,
      ),
    ).toEqual([-20, -5, 0, 0]);
  });

  it("fades with the size of the effect, and has no strength when uncertain", () => {
    const [row] = aftermathFor(
      "severalAlcoholicDrinks",
      ["energy"],
      seriesWith(DAYS, {
        alcoholicDrinks: drinks,
        energy: afterDrinks(4, [0, -2, -0.3]),
      }),
    ).rows;
    const [onTheDay, next, after = 0, third] =
      row?.cells.map(({ strength }) => strength) ?? [];

    expect([onTheDay, next, third]).toEqual([0, 1, 0]);
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(0.7);
  });

  it("does not compare an outcome measured together with the trigger", () => {
    const { rows, state } = aftermathFor(
      "shortNight",
      ["sleepScore"],
      seriesWith(DAYS, { sleepScore: drinks, sleepDuration: drinks }),
    );

    expect(rows).toEqual([
      {
        outcome: "sleepScore",
        measuredTogether: true,
        baseline: { average: null, days: 0 },
        cells: [],
      },
    ]);
    expect(state).toBe("tooFewDays");
  });

  it("counts the days it has while there are fewer than five", () => {
    const { rows, state } = aftermathFor(
      "severalAlcoholicDrinks",
      ["mood"],
      seriesWith(24, {
        alcoholicDrinks: drinks.slice(0, 24),
        mood: Array.from({ length: 24 }, () => 3),
      }),
    );

    expect(state).toBe("tooFewDays");
    expect(rows[0]?.cells[0]).toEqual({
      momentText: "the trigger day",
      after: { average: null, days: 3 },
      difference: null,
      strength: 0,
    });
    expect(aftermathFor("run", ["mood"], seriesWith(24)).state).toBe("noData");
  });

  it("uses no causal or medical word", () => {
    expect(
      [...DAY_MOMENTS, ...NIGHT_MOMENTS].filter((text) =>
        CAUSAL_OR_MEDICAL.test(text),
      ),
    ).toEqual([]);
  });
});
