import { describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testSleep } from "../../../test/garmin-records.js";
import { PUSH_UP, repsSet, setsOf } from "../../../test/gym-records.js";
import { beers, weighedDay } from "../../../test/score-days.js";
import {
  TUESDAY_15_DECEMBER,
  drinksLoweringTheNextNight,
} from "../../../test/statistics-series.js";
import {
  type CalendarDate,
  addDays,
} from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import { DEFAULT_SETTINGS } from "../../domain/settings/settings.js";
import type { StatisticSeriesKey } from "../../domain/statistics/statistic-series.js";
import type { StatisticsInsights } from "../../domain/statistics/statistics-insights.js";
import {
  GetStatisticsInsights,
  type StatisticsReaders,
} from "./get-statistics-insights.js";

const NOON = new Date("2026-12-15T11:00:00Z");
const THREE_AT_NIGHT = new Date("2026-12-15T02:00:00Z");
const DAYS = 90;
const LONG_AGO = 500;

function ago(days: number): CalendarDate {
  return addDays(TUESDAY_15_DECEMBER, -days);
}

function startingOn(date: CalendarDate | null): FakeSettingsRepository {
  return new FakeSettingsRepository({
    ...DEFAULT_SETTINGS,
    statisticsFrom: date,
  });
}

function readersWith(
  parts: Partial<StatisticsReaders> = {},
): StatisticsReaders {
  const learning = createFakeLearningStore();
  return {
    dayLogs: new FakeDayLogRepository(),
    garminRecords: new FakeGarminRecordRepository(),
    goals: new FakeGoalsRepository(),
    gym: new FakeGymRepository(),
    series: learning.series,
    videos: learning.videos,
    books: learning.books,
    vocabulary: learning.vocabulary,
    settings: startingOn(ago(LONG_AGO)),
    ...parts,
  };
}

function useCase(
  parts: Partial<StatisticsReaders> = {},
  now = NOON,
): GetStatisticsInsights {
  return new GetStatisticsInsights(readersWith(parts), new FixedClock(now));
}

function valuesOf(view: StatisticsInsights, key: StatisticSeriesKey) {
  return view.series.find((series) => series.key === key);
}

function linkedReaders(): Partial<StatisticsReaders> {
  const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);
  return {
    dayLogs: new FakeDayLogRepository(
      drinks.map((count, day) => ({
        ...emptyDayLog(ago(DAYS - 1 - day)),
        weightKg: 90,
        mood: 3,
        drinks: count === null || count === 0 ? [] : [beers(count)],
      })),
    ),
    garminRecords: new FakeGarminRecordRepository({
      sleeps: sleepScore.map((score, day) =>
        testSleep(ago(DAYS - 1 - day), { score }),
      ),
    }),
  };
}

describe("GetStatisticsInsights", () => {
  it("covers the days asked, up to the current log day", async () => {
    const view = await useCase().execute(30, "en");

    expect(view.period).toMatchObject({
      from: ago(29),
      to: TUESDAY_15_DECEMBER,
    });
    expect(view.series).toHaveLength(22);
    expect(view.series.every(({ values }) => values.length === 30)).toBe(true);
    expect(
      (await useCase({}, THREE_AT_NIGHT).execute(30, "en")).period.to,
    ).toEqual(ago(1));
  });

  it.each([30, 90, 365] as const)(
    "gives over %i days the end of the whole period, value for value",
    async (asked) => {
      const readers = linkedReaders();
      const whole = await useCase(readers).execute(null, "en");
      const { period, series } = await useCase(readers).execute(asked, "en");

      expect(period.days).toBe(Math.min(asked, whole.period.days));
      for (const { key, values, averages } of series) {
        const all = valuesOf(whole, key);
        expect(values, key).toEqual(all?.values.slice(-period.days));
        expect(averages, key).toEqual(
          asked === 30 ? null : all?.averages?.slice(-period.days),
        );
      }
    },
  );

  it("finds the link between the drinks and the next night, and speaks of it", async () => {
    const view = await useCase(linkedReaders()).execute(90, "en");

    expect(view.links[0]).toMatchObject({
      first: "alcoholicDrinks",
      second: "sleepScore",
      delay: "nextNight",
      direction: "opposite",
    });
    expect(view.sentences.day).toContain(
      "alcoholic drinks go with a lower sleep score the next night",
    );
    expect(view.readiness.state).toBe("enough");
  });

  it("keeps the same sentences whatever the period shown", async () => {
    const readers = linkedReaders();
    const [short, middle, long] = await Promise.all(
      ([30, 90, 365] as const).map((days) =>
        useCase(readers).execute(days, "en"),
      ),
    );

    expect(middle?.sentences.day).not.toBeNull();
    expect(short?.sentences).toEqual(middle?.sentences);
    expect(long?.sentences).toEqual(middle?.sentences);
  });

  it("averages seven days from the first day shown, with the days before it, and not at 30 days", async () => {
    const dayLogs = new FakeDayLogRepository(
      Array.from({ length: 100 }, (_, day) => weighedDay(ago(day), 90)),
    );
    const ninety = valuesOf(
      await useCase({ dayLogs }).execute(90, "en"),
      "weight",
    );
    const thirty = valuesOf(
      await useCase({ dayLogs }).execute(30, "en"),
      "weight",
    );

    expect(ninety?.averages).toHaveLength(90);
    expect(ninety?.averages?.[0]).toBe(90);
    expect(thirty?.averages).toBeNull();
  });

  it("remembers a first workout older than the period to count the days without one", async () => {
    const gym = new FakeGymRepository();
    for (const day of [ago(400), ago(3)]) {
      await gym.addWorkout({
        day,
        routineId: null,
        startMinute: null,
        durationSeconds: null,
        notes: null,
        sets: setsOf(4, repsSet(PUSH_UP, 10)),
      });
    }
    const dayLogs = new FakeDayLogRepository([
      { ...emptyDayLog(ago(20)), mood: 3 },
    ]);
    const sets = valuesOf(
      await useCase({ gym, dayLogs }).execute(30, "en"),
      "gymSets",
    );

    expect(sets?.values[9]).toBe(0);
    expect(sets?.values[26]).toBe(4);
    expect(sets?.values.filter((value) => value !== null)).toHaveLength(2);
  });

  it("tells the next weight milestone when nothing else can be said", async () => {
    const dayLogs = new FakeDayLogRepository(
      Array.from({ length: 20 }, (_, day) =>
        weighedDay(ago(day), 101 + day * 0.05),
      ),
    );
    const goals = new FakeGoalsRepository({
      ...EMPTY_GOALS,
      targetWeightKg: 92,
    });
    const { sentences } = await useCase({ dayLogs, goals }).execute(90, "en");

    expect(sentences.day).toBeNull();
    expect(sentences.week).toMatch(
      /^Next weight milestone: 100 kg, 1 kg to go/,
    );
  });

  it("says how many days are missing", async () => {
    const dayLogs = new FakeDayLogRepository(
      Array.from({ length: 13 }, (_, day) => ({
        ...emptyDayLog(ago(day)),
        mood: 3,
        energy: 4,
      })),
    );

    expect((await useCase({ dayLogs }).execute(90, "en")).readiness).toEqual({
      state: "tooFewDays",
      pairedDays: 12,
      daysNeeded: 9,
    });
    expect((await useCase().execute(90, "en")).readiness.state).toBe("noData");
  });

  it("runs from the start date to today when no length is asked", async () => {
    const settings = startingOn(ago(40));
    const view = await useCase({ ...linkedReaders(), settings }).execute(
      null,
      "en",
    );

    expect(view.asked).toBeNull();
    expect(view.start).toEqual(ago(40));
    expect(view.period).toEqual({
      from: ago(40),
      to: TUESDAY_15_DECEMBER,
      days: 41,
    });
    expect(view.series.every(({ values }) => values.length === 41)).toBe(true);
  });

  it("starts by itself on the first day with a manual entry", async () => {
    const settings = startingOn(null);
    const view = await useCase({ ...linkedReaders(), settings }).execute(
      null,
      "en",
    );

    expect(view.start).toEqual(ago(DAYS - 1));
  });

  it("ignores every day before the start date, in every computation", async () => {
    const settings = startingOn(ago(29));
    const everything = { ...linkedReaders(), settings };
    const view = await useCase(everything).execute(365, "en");
    const { dayLogs, garminRecords } = linkedReaders();
    const onlyCounted: Partial<StatisticsReaders> = {
      settings,
      dayLogs: new FakeDayLogRepository(
        await (dayLogs as FakeDayLogRepository).findRange(ago(29), ago(0)),
      ),
      garminRecords: new FakeGarminRecordRepository({
        sleeps: await (garminRecords as FakeGarminRecordRepository).findSleeps(
          ago(29),
          ago(0),
        ),
      }),
    };

    expect(view.period).toMatchObject({ from: ago(29), days: 30 });
    expect(view).toEqual(await useCase(onlyCounted).execute(365, "en"));
    expect(view.sentences.day).toContain("ince 16 Nov");
  });

  it("averages no day before the start date", async () => {
    const dayLogs = new FakeDayLogRepository(
      Array.from({ length: 100 }, (_, day) => weighedDay(ago(day), 90)),
    );
    const view = await useCase({
      dayLogs,
      settings: startingOn(ago(39)),
    }).execute(null, "en");

    expect(valuesOf(view, "weight")?.averages?.slice(0, 4)).toEqual([
      null,
      null,
      null,
      90,
    ]);
  });

  it("forgets the weights before the start date in the next milestone", async () => {
    const dayLogs = new FakeDayLogRepository(
      Array.from({ length: 20 }, (_, day) =>
        weighedDay(ago(day), 101 + day * 0.05),
      ),
    );
    const goals = new FakeGoalsRepository({
      ...EMPTY_GOALS,
      targetWeightKg: 92,
    });
    const { sentences } = await useCase({
      dayLogs,
      goals,
      settings: startingOn(ago(9)),
    }).execute(90, "en");

    expect(sentences.week).toBeNull();
  });

  it("only reads: no method that stores anything is ever called", async () => {
    const called: string[] = [];
    const watched = Object.fromEntries(
      Object.entries(readersWith(linkedReaders())).map(([name, reader]) => [
        name,
        new Proxy(reader as object, {
          get: (target, method) => {
            called.push(String(method));
            const value = Reflect.get(target, method, target) as unknown;
            return typeof value === "function"
              ? (value.bind(target) as unknown)
              : value;
          },
        }),
      ]),
    ) as unknown as StatisticsReaders;

    await new GetStatisticsInsights(watched, new FixedClock(NOON)).execute(
      365,
      "en",
    );

    expect(new Set(called)).toEqual(
      new Set([
        "listLoggedDates",
        "findRange",
        "findSleeps",
        "findDailySummaries",
        "findActivities",
        "findWorkoutsUntil",
        "findViewingsBetween",
        "findBetween",
        "list",
        "load",
        "findFirstWeight",
        "findLastWeight",
        "listWeights",
      ]),
    );
  });
});
