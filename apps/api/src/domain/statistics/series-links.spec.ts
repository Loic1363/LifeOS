import { describe, expect, it } from "vitest";
import {
  TUESDAY_15_DECEMBER,
  drinksLoweringTheNextNight,
  noise,
  seriesWith,
} from "../../../test/statistics-series.js";
import { createSeededRandom } from "../numbers/seeded-random.js";
import type { DailyValues } from "./daily-values.js";
import {
  LINK_CANDIDATES,
  type LagDays,
  type LinkDelay,
  delayOf,
  measureLink,
  pairedDays,
  readinessOf,
  strengthOf,
  strongestLinks,
} from "./series-links.js";
import {
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import { periodEndingOn, weekdayAt } from "./statistics-period.js";

const DAYS = 90;
const PERIOD = periodEndingOn(TUESDAY_15_DECEMBER, DAYS);
const EVERY_DAY = Array.from({ length: DAYS }, (_, day) => day);

function knownOnly(values: DailyValues, known: number): DailyValues {
  return values.map((value, day) => (day < known ? value : null));
}

function pairName(first: string, second: string): string {
  return [first, second].sort().join();
}

describe("pairedDays", () => {
  it("pairs the same day, or a day with the next one, without missing values", () => {
    expect(pairedDays([1, 2, null, 4], [5, null, 7, 8], 0)).toEqual({
      positions: [0, 3],
      first: [1, 4],
      second: [5, 8],
    });
    expect(pairedDays([1, 2, null, 4], [5, null, 7, 8], 1)).toEqual({
      positions: [1],
      first: [2],
      second: [7],
    });
  });
});

describe("the pairs that are tested", () => {
  const pairs = new Set(
    LINK_CANDIDATES.map(({ first, second }) => pairName(first, second)),
  );

  it("are tested on the same day, and one day later both ways", () => {
    expect(
      LINK_CANDIDATES.filter(
        ({ first, second }) =>
          pairName(first, second) === "alcoholicDrinks,energy",
      ),
    ).toEqual([
      { first: "alcoholicDrinks", second: "energy", lagDays: 0 },
      { first: "alcoholicDrinks", second: "energy", lagDays: 1 },
      { first: "energy", second: "alcoholicDrinks", lagDays: 1 },
    ]);
  });

  it.each([
    ["sleepDuration", "sleepScore"],
    ["deepSleep", "sleepScore"],
    ["deepSleep", "sleepDuration"],
    ["runningDistance", "steps"],
    ["bodyBattery", "stress"],
    ["bodyBattery", "sleepScore"],
    ["bodyBattery", "sleepDuration"],
    ["bodyBattery", "deepSleep"],
    ["bodyBattery", "restingHeartRate"],
    ["bodyBattery", "steps"],
    ["bodyBattery", "runningDistance"],
    ["restingHeartRate", "stress"],
    ["sleepScore", "stress"],
    ["lightSleep", "sleepScore"],
    ["lightSleep", "sleepDuration"],
    ["deepSleep", "lightSleep"],
    ["bodyBattery", "lightSleep"],
    ["remSleep", "sleepScore"],
    ["remSleep", "sleepDuration"],
    ["deepSleep", "remSleep"],
    ["bodyBattery", "remSleep"],
    ["awakeTime", "sleepScore"],
    ["awakeTime", "sleepDuration"],
    ["awakeTime", "deepSleep"],
    ["awakeTime", "bodyBattery"],
    ["lightSleep", "remSleep"],
    ["awakeTime", "lightSleep"],
    ["awakeTime", "remSleep"],
  ])("never hold %s with %s, linked by construction", (first, second) => {
    expect(pairs).not.toContain(pairName(first, second));
  });

  it("hold every other pair", () => {
    const series = STATISTIC_SERIES_KEYS.length;
    const others = (series * (series - 1)) / 2 - 28;

    expect(pairs.size).toBe(others);
    expect(LINK_CANDIDATES).toHaveLength(others * 3);
  });

  it("put the night first when both values carry the same date", () => {
    expect(
      LINK_CANDIDATES.filter(
        ({ second, lagDays }) => lagDays === 0 && second === "sleepScore",
      ),
    ).toEqual([]);
    expect(LINK_CANDIDATES).toContainEqual({
      first: "sleepScore",
      second: "weight",
      lagDays: 0,
    });
  });
});

describe("delayOf", () => {
  it.each<[StatisticSeriesKey, StatisticSeriesKey, LagDays, LinkDelay]>([
    ["alcoholicDrinks", "energy", 0, "sameDay"],
    ["alcoholicDrinks", "energy", 1, "nextDay"],
    ["alcoholicDrinks", "sleepScore", 1, "nextNight"],
    ["sleepScore", "energy", 0, "followingDay"],
    ["sleepScore", "energy", 1, "oneDayLater"],
  ])("from %s to %s, %i day apart, is %s", (first, second, lagDays, delay) => {
    expect(delayOf({ first, second, lagDays })).toBe(delay);
  });
});

describe("strengthOf", () => {
  it.each([
    [0.249, null],
    [0.25, "light"],
    [-0.399, "light"],
    [0.4, "clear"],
    [-0.599, "clear"],
    [0.6, "strong"],
    [-1, "strong"],
  ] as const)("of %d is %s", (coefficient, strength) => {
    expect(strengthOf(coefficient)).toBe(strength);
  });
});

describe("the sample rules of a link", () => {
  const random = createSeededRandom(3);
  const varied = noise(random, DAYS);
  const other = noise(random, DAYS);

  it("needs 21 paired days", () => {
    const measured = (known: number) =>
      measureLink(PERIOD, pairedDays(knownOnly(varied, known), other, 0));

    expect(measured(20)).toBeNull();
    expect(measured(21)).toMatchObject({ days: 21 });
  });

  it("needs 7 days away from the most common value in each series", () => {
    const rare = (count: number): DailyValues =>
      EVERY_DAY.map((day) => (day % 11 === 0 && day / 11 < count ? 2 : 0));

    expect(measureLink(PERIOD, pairedDays(rare(6), varied, 0))).toBeNull();
    expect(measureLink(PERIOD, pairedDays(varied, rare(6), 0))).toBeNull();
    expect(measureLink(PERIOD, pairedDays(rare(7), varied, 0))).not.toBeNull();
  });

  it("measures the same shape as 1 and the opposite one as -1", () => {
    const measured = (second: DailyValues) =>
      measureLink(PERIOD, pairedDays(varied, second, 0))?.coefficient;

    expect(measured(varied.map((value) => value ** 3))).toBeCloseTo(1);
    expect(measured(varied.map((value) => -value))).toBeCloseTo(-1);
  });

  it("counts fewer independent days when consecutive days resemble each other", () => {
    const slow = EVERY_DAY.map((day) => Math.sin(day / 4));
    const slowToo = EVERY_DAY.map(
      (day) => Math.sin(day / 4 + 1) + (varied[day] ?? 0) / 4,
    );
    const pair = measureLink(PERIOD, pairedDays(slow, slowToo, 0));
    const strength = Math.abs(pair?.coefficient ?? 0);
    const unrelatedDays = measureLink(
      PERIOD,
      pairedDays(
        varied,
        varied.map(
          (value, day) =>
            value * strength +
            (other[day] ?? 0) * Math.sqrt(1 - strength * strength),
        ),
        0,
      ),
    );

    expect(strength).toBeGreaterThan(0.25);
    expect(pair?.chance ?? 0).toBeGreaterThan(unrelatedDays?.chance ?? 1);
  });
});

describe("strongestLinks", () => {
  const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);

  it("finds a real link once, at its own delay, with its days", () => {
    expect(
      strongestLinks(
        PERIOD,
        seriesWith(DAYS, { alcoholicDrinks: drinks, sleepScore }),
      ),
    ).toEqual([
      {
        first: "alcoholicDrinks",
        second: "sleepScore",
        lagDays: 1,
        delay: "nextNight",
        direction: "opposite",
        strength: "strong",
        coefficient: expect.any(Number) as number,
        days: DAYS - 1,
      },
    ]);
  });

  it("ranks the strongest first", () => {
    const random = createSeededRandom(21);
    const base = noise(random, DAYS);
    const around = (spread: number) =>
      base.map((value) => value + random.between(-spread, spread));
    const links = strongestLinks(
      PERIOD,
      seriesWith(DAYS, { mood: base, energy: around(0.4), coffee: around(1) }),
    );
    const strengths = links.map((link) => Math.abs(link.coefficient));

    expect(links[0]).toMatchObject({ first: "mood", second: "energy" });
    expect(links.length).toBeGreaterThan(1);
    expect(strengths).toEqual(
      [...strengths].sort((left, right) => right - left),
    );
  });

  it("shows nothing for series that only share a trend", () => {
    const random = createSeededRandom(5);
    const rising = noise(random, DAYS).map((value, day) => day + value);
    const falling = noise(random, DAYS).map((value, day) => value - day);

    expect(
      strongestLinks(
        PERIOD,
        seriesWith(DAYS, { weight: falling, pagesRead: rising }),
      ),
    ).toEqual([]);
  });

  it("shows nothing for series that only share a weekday habit", () => {
    const random = createSeededRandom(6);
    const onWeekends = (): DailyValues =>
      noise(random, DAYS).map(
        (value, day) => (weekdayAt(PERIOD, day) >= 6 ? 5 : 0) + value,
      );

    expect(
      strongestLinks(
        PERIOD,
        seriesWith(DAYS, {
          outings: onWeekends(),
          runningDistance: onWeekends(),
        }),
      ),
    ).toEqual([]);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])(
    "shows nothing for random values in every series, draw %i",
    (seed) => {
      const random = createSeededRandom(seed * 1000);
      const values = Object.fromEntries(
        STATISTIC_SERIES_KEYS.map((key) => [key, noise(random, DAYS)]),
      );

      expect(strongestLinks(PERIOD, seriesWith(DAYS, values))).toEqual([]);
    },
  );

  it("shows nothing with too few days, however strong the link", () => {
    expect(
      strongestLinks(
        PERIOD,
        seriesWith(DAYS, {
          alcoholicDrinks: knownOnly(drinks, 20),
          sleepScore: knownOnly(sleepScore, 21),
        }),
      ),
    ).toEqual([]);
  });
});

describe("readinessOf", () => {
  const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);

  it("says there is no data at all", () => {
    expect(readinessOf(seriesWith(DAYS))).toEqual({
      state: "noData",
      pairedDays: 0,
      daysNeeded: 21,
    });
  });

  it("counts the days the closest pair still needs", () => {
    expect(
      readinessOf(
        seriesWith(DAYS, {
          mood: knownOnly(drinks, 12),
          energy: knownOnly(sleepScore, 30),
        }),
      ),
    ).toEqual({ state: "tooFewDays", pairedDays: 12, daysNeeded: 9 });
  });

  it("does not count a pair that is never tested", () => {
    expect(
      readinessOf(seriesWith(DAYS, { sleepScore, sleepDuration: sleepScore })),
    ).toMatchObject({ state: "tooFewDays", pairedDays: 0 });
  });

  it("is enough from 21 paired days", () => {
    expect(
      readinessOf(
        seriesWith(DAYS, { mood: knownOnly(drinks, 21), energy: sleepScore }),
      ),
    ).toMatchObject({ state: "enough", daysNeeded: 0 });
  });
});
