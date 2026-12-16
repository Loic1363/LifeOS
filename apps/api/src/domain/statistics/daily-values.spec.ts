import { describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import { glassesOfWater } from "../../../test/life-history.js";
import { beers, outingDay, weighedDay } from "../../../test/score-days.js";
import {
  NO_SOURCES,
  TUESDAY_15_DECEMBER,
} from "../../../test/statistics-series.js";
import { type CalendarDate, addDays } from "../calendar/calendar-date.js";
import { emptyDayLog } from "../day/day-log.js";
import type { DrinkServing } from "../day/drink-serving.js";
import {
  type DailyValues,
  type StatisticsSources,
  dailySeries,
  latestDaysOf,
  presentValues,
} from "./daily-values.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import { periodEndingOn } from "./statistics-period.js";

const DAYS = 5;
const PERIOD = periodEndingOn(TUESDAY_15_DECEMBER, DAYS);
const COFFEES: DrinkServing = {
  type: "coffee",
  sizeMl: null,
  quantity: 2,
  abvPercent: null,
};
const NOTHING: DailyValues = [null, null, null, null, null];

function ago(days: number): CalendarDate {
  return addDays(TUESDAY_15_DECEMBER, -days);
}

function valuesOf(
  key: StatisticSeriesKey,
  sources: Partial<StatisticsSources>,
): DailyValues {
  return dailySeries(PERIOD, { ...NO_SOURCES, ...sources })[key];
}

describe("the daily values entered by hand", () => {
  it("keeps real weigh-ins, today's included, and never an estimated weight", () => {
    const days = [
      { ...weighedDay(ago(4), 90), weightEstimated: true },
      weighedDay(ago(2), 89.5),
      weighedDay(ago(0), 89.2),
    ];

    expect(valuesOf("weight", { days })).toEqual([
      null,
      null,
      89.5,
      null,
      89.2,
    ]);
  });

  it("counts no alcoholic drink and no outing as zero on a logged day only", () => {
    const days = [
      { ...emptyDayLog(ago(4)), drinks: [beers(3)] },
      { ...emptyDayLog(ago(3)), mood: 4 },
      { ...weighedDay(ago(2), 90), weightEstimated: true },
      outingDay(ago(1), 2),
    ];

    expect(valuesOf("alcoholicDrinks", { days })).toEqual([
      3,
      0,
      null,
      0,
      null,
    ]);
    expect(valuesOf("outings", { days })).toEqual([0, 0, null, 2, null]);
  });

  it("counts no coffee as zero on a day with a drink, and never missing water", () => {
    const days = [
      { ...emptyDayLog(ago(4)), drinks: [COFFEES, glassesOfWater(4)] },
      { ...emptyDayLog(ago(3)), drinks: [beers(1)] },
      { ...emptyDayLog(ago(2)), mood: 3 },
    ];

    expect(valuesOf("coffee", { days })).toEqual([2, 0, null, null, null]);
    expect(valuesOf("water", { days })).toEqual([1000, null, null, null, null]);
  });

  it("reads mood and energy as they were given", () => {
    const days = [{ ...emptyDayLog(ago(1)), mood: 4, energy: 2 }];

    expect(valuesOf("mood", { days })).toEqual([null, null, null, 4, null]);
    expect(valuesOf("energy", { days })).toEqual([null, null, null, 2, null]);
  });
});

describe("the daily values of Garmin", () => {
  it("dates a night by its morning and skips durations outside 3 to 12 hours", () => {
    const sleeps = [
      testSleep(ago(3), { score: 71, totalSeconds: 25000, deepSeconds: 5000 }),
      testSleep(ago(2), { score: null, totalSeconds: 3600, deepSeconds: 900 }),
      testSleep(ago(0), { score: 80, totalSeconds: 28800, deepSeconds: 6000 }),
    ];

    expect(valuesOf("sleepScore", { sleeps })).toEqual([
      null,
      71,
      null,
      null,
      80,
    ]);
    expect(valuesOf("sleepDuration", { sleeps })).toEqual([
      null,
      25000,
      null,
      null,
      28800,
    ]);
    expect(valuesOf("deepSleep", { sleeps })).toEqual([
      null,
      5000,
      null,
      null,
      6000,
    ]);
  });

  it("gives each phase of a plausible night, and nothing for a phase Garmin did not give", () => {
    const sleeps = [
      testSleep(ago(3), {
        totalSeconds: 25000,
        deepSeconds: 5000,
        lightSeconds: 14000,
        remSeconds: 6000,
        awakeSeconds: 900,
      }),
      testSleep(ago(2), {
        totalSeconds: 3600,
        lightSeconds: 2000,
        remSeconds: 700,
        awakeSeconds: 60,
      }),
      testSleep(ago(0), {
        totalSeconds: 25000,
        lightSeconds: 15000,
        remSeconds: null,
        awakeSeconds: 0,
      }),
    ];

    expect(valuesOf("lightSleep", { sleeps })).toEqual([
      null,
      14000,
      null,
      null,
      15000,
    ]);
    expect(valuesOf("remSleep", { sleeps })).toEqual([
      null,
      6000,
      null,
      null,
      null,
    ]);
    expect(valuesOf("awakeTime", { sleeps })).toEqual([
      null,
      900,
      null,
      null,
      0,
    ]);
  });

  it("keeps today's resting heart rate and drops what today still changes", () => {
    const summaries = [
      testDailySummary(ago(1), {
        steps: 9000,
        restingHeartRate: 54,
        averageStress: 31,
        bodyBatteryHighest: 82,
      }),
      testDailySummary(ago(0), { steps: 2000, restingHeartRate: 55 }),
    ];

    expect(valuesOf("restingHeartRate", { summaries }).slice(3)).toEqual([
      54, 55,
    ]);
    expect(valuesOf("steps", { summaries }).slice(3)).toEqual([9000, null]);
    expect(valuesOf("stress", { summaries }).slice(3)).toEqual([31, null]);
    expect(valuesOf("bodyBattery", { summaries }).slice(3)).toEqual([82, null]);
  });

  it("adds the runs of a day, and reads Garmin data without a run as zero", () => {
    const activities = [
      testActivity(1, ago(4), { distanceM: 5000 }),
      testActivity(2, ago(4), { distanceM: 2500 }),
      testActivity(3, ago(3), { typeKey: "cycling", distanceM: 20000 }),
    ];
    const summaries = [testDailySummary(ago(3))];
    const sleeps = [testSleep(ago(1))];

    expect(
      valuesOf("runningDistance", { activities, summaries, sleeps }),
    ).toEqual([7500, 0, null, 0, null]);
  });
});

describe("the daily values of practice", () => {
  const usedDays = [4, 3, 2, 1].map((days) => ({
    ...emptyDayLog(ago(days)),
    mood: 3,
  }));

  it("counts zero from the first entry, on days something was entered by hand", () => {
    const gymDays = [{ date: ago(3), sets: 9 }];

    expect(valuesOf("gymSets", { gymDays, days: usedDays })).toEqual([
      null,
      9,
      0,
      0,
      null,
    ]);
    expect(
      valuesOf("gymSets", { gymDays, days: usedDays.slice(0, 3) }),
    ).toEqual([null, 9, 0, null, null]);
    expect(valuesOf("gymSets", { days: usedDays })).toEqual(NOTHING);
  });

  it("knows a first entry older than the period", () => {
    const gymDays = [{ date: ago(200), sets: 9 }];

    expect(valuesOf("gymSets", { gymDays, days: usedDays })).toEqual([
      0,
      0,
      0,
      0,
      null,
    ]);
  });

  it("adds English episodes at forty minutes and videos at their length", () => {
    const viewings = [
      { day: ago(4), audioLanguage: "english" as const },
      { day: ago(3), audioLanguage: "french" as const },
    ];
    const videos = [{ day: ago(4), durationSeconds: 600 }];

    expect(valuesOf("englishTime", { viewings, videos })).toEqual([
      3000,
      0,
      null,
      null,
      null,
    ]);
  });

  it("adds the pages of every book and the new words of a day", () => {
    const books = [
      [
        { day: ago(4), page: 20 },
        { day: ago(2), page: 50 },
      ],
      [{ day: ago(2), page: 5 }],
    ];
    const newWordDays = [ago(3), ago(3), ago(1)];

    expect(valuesOf("pagesRead", { books, newWordDays })).toEqual([
      20,
      0,
      35,
      0,
      null,
    ]);
    expect(valuesOf("newWords", { books, newWordDays })).toEqual([
      null,
      2,
      0,
      1,
      null,
    ]);
  });
});

describe("the shape of the daily series", () => {
  it("has one empty place per day for every series without a source", () => {
    for (const values of Object.values(dailySeries(PERIOD, NO_SOURCES))) {
      expect(values).toEqual(NOTHING);
    }
  });

  it("ignores what lies outside the period and keeps the latest days asked", () => {
    const days = [weighedDay(ago(5), 99), weighedDay(ago(1), 90)];
    const series = dailySeries(PERIOD, { ...NO_SOURCES, days });

    expect(presentValues(series.weight)).toEqual([90]);
    expect(latestDaysOf(series, 2).weight).toEqual([90, null]);
  });
});
