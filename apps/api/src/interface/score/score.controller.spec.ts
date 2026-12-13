import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import {
  apiErrorResponseSchema,
  scoreHistoryResponseSchema,
  scoreResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.js";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.js";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "../../../test/fake-learning-repositories.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity, testSleep } from "../../../test/garmin-records.js";
import { parseBody } from "../../../test/response-body.js";
import { drinkingDay, outingDay, soberDay } from "../../../test/score-days.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { DemoDataSeeding } from "../../application/demo/demo-data-seeding.js";
import { generateDemoData } from "../../application/demo/generate-demo-data.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { EMPTY_GOALS, type Goals } from "../../domain/goals/goals.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const NOON_ON_THE_THIRTEENTH = new Date("2026-11-13T12:00:00Z");
const THREE_AT_NIGHT_ON_THE_THIRTEENTH = new Date("2026-11-13T02:00:00Z");

const GOALS: Goals = {
  ...EMPTY_GOALS,
  weeklyDrinkLimit: 7,
  weeklyAlcoholFreeDays: 5,
  weeklyRunningKm: 21,
};

interface Stores {
  readonly dayLogs?: FakeDayLogRepository;
  readonly goals?: FakeGoalsRepository;
  readonly garminRecords?: FakeGarminRecordRepository;
  readonly clock?: FixedClock;
  readonly learning?: FakeLearningStore;
  readonly gym?: FakeGymRepository;
}

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

async function start(stores: Stores = {}): Promise<TestApi> {
  api = await startTestApi({
    dayLogs: stores.dayLogs ?? new FakeDayLogRepository(),
    goals: stores.goals ?? new FakeGoalsRepository(),
    clock: stores.clock ?? new FixedClock(NOON_ON_THE_THIRTEENTH),
    garminRecords: stores.garminRecords ?? new FakeGarminRecordRepository(),
    ...(stores.learning === undefined ? {} : { learning: stores.learning }),
    ...(stores.gym === undefined ? {} : { gym: stores.gym }),
  });
  return api;
}

const OWN_SENSE = {
  partOfSpeech: "verb",
  definition: null,
  translation: "calculer",
  example: null,
  source: "own",
  ownNote: null,
} as const;

async function learningOfTheLastWeeks(): Promise<FakeLearningStore> {
  const learning = createFakeLearningStore();
  const series = await learning.series.add({
    tvmazeId: 526,
    name: "The Office",
    premiered: null,
    ended: null,
    network: null,
    tvmazeUrl: null,
    status: "in_progress",
    cover: null,
    takenAt: NOON_ON_THE_THIRTEENTH,
    episodes: [
      { tvmazeId: 1, season: 1, number: 1, title: "Pilot", airDate: null },
      {
        tvmazeId: 2,
        season: 1,
        number: 2,
        title: "Diversity Day",
        airDate: null,
      },
    ],
  });
  const [pilot, second] = series.episodes;
  if (pilot === undefined || second === undefined) {
    throw new Error("The test series has no episode");
  }
  const watch = (
    episodeId: number,
    day: CalendarDate,
    audioLanguage: "english" | "french" = "english",
  ) =>
    learning.series.addViewing({
      episodeId,
      day,
      audioLanguage,
      subtitles: "english",
    });
  await watch(pilot.id, addDays(TODAY, -10));
  await watch(pilot.id, addDays(TODAY, -3));
  await watch(pilot.id, addDays(TODAY, -3));
  await watch(second.id, addDays(TODAY, -2), "french");
  const book = await learning.books.add({
    title: "Project Hail Mary",
    authors: ["Andy Weir"],
    language: "english",
    pageCount: 476,
    status: "in_progress",
    finishedOn: null,
    openLibraryWorkKey: null,
    openLibraryEditionKey: null,
    cover: null,
  });
  await learning.books.saveMark(book.id, {
    day: addDays(TODAY, -11),
    page: 40,
  });
  await learning.books.saveMark(book.id, {
    day: addDays(TODAY, -3),
    page: 100,
  });
  const word = await learning.vocabulary.add({
    term: "work out",
    normalizedTerm: "work out",
    phonetic: null,
    sourceUrl: null,
    audio: null,
    sense: OWN_SENSE,
    sighting: {
      place: { kind: "episode", episodeId: pilot.id },
      day: addDays(TODAY, -10),
      line: null,
      contextNote: null,
    },
  });
  await learning.vocabulary.addSense(
    word.id,
    { ...OWN_SENSE, translation: "s'entraîner" },
    {
      place: { kind: "book", bookId: book.id, page: 12 },
      day: addDays(TODAY, -1),
      line: null,
      contextNote: null,
    },
  );
  await learning.vocabulary.add({
    term: "numb",
    normalizedTerm: "numb",
    phonetic: null,
    sourceUrl: null,
    audio: null,
    sense: { ...OWN_SENSE, partOfSpeech: "adjective", translation: "engourdi" },
    sighting: {
      place: { kind: "book", bookId: book.id, page: 48 },
      day: addDays(TODAY, -3),
      line: null,
      contextNote: null,
    },
  });
  const firstSense = (await learning.vocabulary.find(word.id))?.senses[0];
  if (firstSense !== undefined) {
    await learning.vocabulary.addSighting(firstSense.id, {
      place: { kind: "episode", episodeId: second.id },
      day: TODAY,
      line: null,
      contextNote: null,
    });
  }
  return learning;
}

async function gymOfTheLastWeeks(): Promise<FakeGymRepository> {
  const gym = new FakeGymRepository();
  const pushUps = (count: number) =>
    Array.from({ length: count }, () => ({
      exerciseId: gym.builtIn("pushUp").id,
      reps: 8,
      seconds: null,
      weightKg: null,
    }));
  const workoutOn = (day: CalendarDate, sets: number) =>
    gym.addWorkout({
      day,
      routineId: null,
      startMinute: null,
      durationSeconds: null,
      notes: null,
      sets: pushUps(sets),
    });
  await workoutOn(addDays(TODAY, -1), 9);
  await workoutOn(addDays(TODAY, -8), 1);
  await workoutOn(addDays(TODAY, -8), 2);
  await workoutOn(addDays(TODAY, -15), 2);
  return gym;
}

async function startWithDemoData(): Promise<TestApi> {
  const dayLogs = new FakeDayLogRepository();
  const goals = new FakeGoalsRepository();
  const clock = new FixedClock(NOON_ON_THE_THIRTEENTH);
  const garminRecords = new FakeGarminRecordRepository();
  const learning = createFakeLearningStore();
  const gym = new FakeGymRepository();
  await new DemoDataSeeding(
    dayLogs,
    goals,
    clock,
    garminRecords,
    new FakeGarminSyncLog(),
    new FakeCalendarRepository(),
    new FakeCalendarEventRepository(),
    learning.series,
    learning.books,
    learning.videos,
    learning.vocabulary,
    gym,
    new FakeMilestonesRepository(),
    new FakeRewardsRepository(),
    new FakeSettingsRepository(),
    new FakeProfileRepository(),
    new FakePlanRepository(),
  ).replaceEverythingWith(generateDemoData(TODAY));
  return start({ dayLogs, goals, clock, garminRecords, learning, gym });
}

async function score(testApi: TestApi, query = "") {
  return parseBody(
    await request(testApi.server)
      .get(`/api/score${query}`)
      .expect(200)
      .expect("Content-Type", /json/),
    scoreResponseSchema,
  );
}

async function history(testApi: TestApi, from: string, to: string) {
  return parseBody(
    await request(testApi.server)
      .get(`/api/score/history?from=${from}&to=${to}`)
      .expect(200)
      .expect("Content-Type", /json/),
    scoreHistoryResponseSchema,
  );
}

function totalsOf(body: Awaited<ReturnType<typeof history>>) {
  return body.weeks.map(({ week, date, total }) => ({ week, date, total }));
}

async function issues(testApi: TestApi, path: string) {
  const response = await request(testApi.server).get(path).expect(400);
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

function pointsByCriterion(body: Awaited<ReturnType<typeof score>>) {
  return Object.fromEntries(
    body.pillars.flatMap((pillar) =>
      pillar.criteria.map((criterion) => [criterion.key, criterion.points]),
    ),
  );
}

function sumOfPillars(body: Awaited<ReturnType<typeof score>>): number {
  return body.pillars.reduce((total, pillar) => total + pillar.points, 0);
}

describe("GET /api/score", () => {
  it("answers zero out of 1000 while nothing is known", async () => {
    const body = await score(await start());

    expect(body).toMatchObject({
      date: "2026-11-13",
      windowFrom: "2026-10-15",
      total: 0,
      maximum: 1000,
      change: 0,
      changeSince: "2026-10-14",
    });
    expect(
      body.pillars.map(({ key, points, maximum, state }) => [
        key,
        points,
        maximum,
        state,
      ]),
    ).toEqual([
      ["health", 0, 400, "tracked"],
      ["learning", 0, 300, "tracked"],
      ["social", 0, 300, "tracked"],
    ]);
    expect(
      body.pillars
        .slice(1)
        .flatMap((pillar) =>
          pillar.criteria.map(({ key, points, maximum, inputs }) => [
            key,
            points,
            maximum,
            "weeklyTarget" in inputs ? inputs.weeklyTarget : null,
          ]),
        ),
    ).toEqual([
      ["englishEpisodes", 0, 120, 5],
      ["reading", 0, 120, 100],
      ["vocabulary", 0, 60, 30],
      ["outings", 0, 300, 2],
    ]);
  });

  it("gives every criterion with its points, maximum and inputs", async () => {
    const testApi = await start({
      goals: new FakeGoalsRepository(GOALS),
      dayLogs: new FakeDayLogRepository([
        soberDay(TODAY),
        drinkingDay(addDays(TODAY, -1), 1),
        outingDay(addDays(TODAY, -2)),
        outingDay(addDays(TODAY, -9)),
      ]),
      learning: await learningOfTheLastWeeks(),
      gym: await gymOfTheLastWeeks(),
      garminRecords: new FakeGarminRecordRepository({
        sleeps: [
          testSleep(TODAY, { score: 80 }),
          testSleep(addDays(TODAY, -1), { score: 71 }),
        ],
        activities: [testActivity(1, TODAY, { distanceM: 30000 })],
      }),
    });

    const body = await score(testApi);

    expect(body.pillars[0]?.criteria).toEqual([
      {
        key: "sleep",
        points: 53,
        maximum: 70,
        inputs: { nights: 2, averageScore: 75.5 },
      },
      {
        key: "alcohol",
        points: 33,
        maximum: 70,
        inputs: {
          weeks: 2,
          daysElapsed: 12,
          alcoholFreeDays: 3,
          alcoholFreeDaysPerWeek: 1.75,
          alcoholFreeDaysTarget: 5,
          weeklyDrinkLimit: 7,
          weeksWithinLimit: 2,
          comparedWeeks: 1,
          weeksNotAbovePrevious: 0,
        },
      },
      {
        key: "running",
        points: 22,
        maximum: 65,
        inputs: { distanceKm: 30, runs: 1, weeklyGoalKm: 21, targetKm: 90 },
      },
      {
        key: "weight",
        points: 0,
        maximum: 65,
        inputs: { headline: null, weightKg: null, weightDate: null },
      },
      {
        key: "gym",
        points: 10,
        maximum: 65,
        inputs: {
          count: 2,
          weeklyTarget: 3,
          cappedCount: 2,
          windowTarget: 12.857143,
        },
      },
      {
        key: "homeUpkeep",
        points: 0,
        maximum: 65,
        inputs: { done: 0, declined: 0, missed: 0, tracked: false },
      },
    ]);
    expect(body.pillars[1]?.criteria).toEqual([
      {
        key: "englishEpisodes",
        points: 17,
        maximum: 120,
        inputs: {
          count: 3,
          weeklyTarget: 5,
          cappedCount: 3,
          windowTarget: 21.428571,
        },
      },
      {
        key: "reading",
        points: 28,
        maximum: 120,
        inputs: {
          count: 100,
          weeklyTarget: 100,
          cappedCount: 100,
          windowTarget: 428.571429,
        },
      },
      {
        key: "vocabulary",
        points: 1,
        maximum: 60,
        inputs: {
          count: 3,
          weeklyTarget: 30,
          cappedCount: 3,
          windowTarget: 128.571429,
        },
      },
    ]);
    expect(body.pillars[2]?.criteria).toEqual([
      {
        key: "outings",
        points: 70,
        maximum: 300,
        inputs: {
          count: 2,
          weeklyTarget: 2,
          cappedCount: 2,
          windowTarget: 8.571429,
        },
      },
    ]);
    expect(body.pillars.map((pillar) => pillar.points)).toEqual([118, 46, 70]);
    expect(body.total).toBe(234);
  });

  it("follows the weekly targets set in the goals", async () => {
    const testApi = await start({
      goals: new FakeGoalsRepository({
        ...GOALS,
        weeklyEnglishEpisodes: 3,
        weeklyPagesRead: 50,
        weeklyNewSenses: 10,
        weeklyOutings: 1,
      }),
      dayLogs: new FakeDayLogRepository([
        outingDay(addDays(TODAY, -2)),
        outingDay(addDays(TODAY, -9)),
      ]),
      learning: await learningOfTheLastWeeks(),
    });

    const body = await score(testApi);

    expect(pointsByCriterion(body)).toMatchObject({
      englishEpisodes: 28,
      reading: 42,
      vocabulary: 4,
      outings: 120,
    });
    expect(
      body.pillars[2]?.criteria.map((criterion) => criterion.inputs),
    ).toEqual([
      {
        count: 2,
        weeklyTarget: 1,
        cappedCount: 1.714286,
        windowTarget: 4.285714,
      },
    ]);
  });

  it("caps a burst week: six outings in one week count as two", async () => {
    const testApi = await start({
      dayLogs: new FakeDayLogRepository([
        outingDay(addDays(TODAY, -9), 4),
        outingDay(addDays(TODAY, -8), 2),
      ]),
    });

    const body = await score(testApi);

    expect(body.pillars[2]).toMatchObject({
      points: 70,
      criteria: [{ inputs: { count: 6, cappedCount: 2 } }],
    });
  });

  it("rounds each criterion, then adds the rounded points into the pillars and the total", async () => {
    const testApi = await start({
      dayLogs: new FakeDayLogRepository([
        soberDay(TODAY),
        soberDay(addDays(TODAY, -1)),
        drinkingDay(addDays(TODAY, -2), 1),
      ]),
      garminRecords: new FakeGarminRecordRepository({
        sleeps: [
          testSleep(TODAY, { score: 70 }),
          testSleep(addDays(TODAY, -1), { score: 71 }),
        ],
        activities: [testActivity(1, TODAY, { distanceM: 13400 })],
      }),
    });

    const body = await score(testApi);

    expect(pointsByCriterion(body)).toEqual({
      sleep: 49,
      alcohol: 41,
      running: 22,
      weight: 0,
      gym: 0,
      homeUpkeep: 0,
      englishEpisodes: 0,
      reading: 0,
      vocabulary: 0,
      outings: 0,
    });
    expect(body.pillars[0]?.points).toBe(112);
    expect(body.total).toBe(112);
  });

  it("gives the change against the score 30 days earlier", async () => {
    const testApi = await start({
      dayLogs: new FakeDayLogRepository([
        outingDay(TODAY),
        outingDay(addDays(TODAY, -40)),
        outingDay(addDays(TODAY, -41)),
        outingDay(addDays(TODAY, -42)),
      ]),
    });

    const now = await score(testApi);
    const before = await score(testApi, "?date=2026-10-14");

    expect(pointsByCriterion(before)).toMatchObject({
      alcohol: 42,
      outings: 70,
    });
    expect(pointsByCriterion(now)).toMatchObject({
      alcohol: 31,
      outings: 35,
    });
    expect(before.total).toBe(112);
    expect(now.total).toBe(66);
    expect(now.change).toBe(-46);
    expect(now.changeSince).toBe(before.date);
    expect(
      now.pillars.map((pillar) => [pillar.key, pillar.points, pillar.change]),
    ).toEqual([
      ["health", 31, -11],
      ["learning", 0, 0],
      ["social", 35, -35],
    ]);
    expect(
      now.pillars.reduce((total, pillar) => total + pillar.change, 0),
    ).toBe(now.change);
  });

  it("gives the level of the score, of the score 30 days earlier, and the points to the next level", async () => {
    const testApi = await start({
      dayLogs: new FakeDayLogRepository([
        outingDay(TODAY),
        outingDay(addDays(TODAY, -40)),
        outingDay(addDays(TODAY, -41)),
        outingDay(addDays(TODAY, -42)),
      ]),
    });

    const now = await score(testApi);
    const before = await score(testApi, "?date=2026-10-14");

    expect(now.level).toEqual({
      current: 0,
      earlier: 1,
      next: { level: 1, points: 34 },
    });
    expect(before.level.current).toBe(1);
    expect(before.level.next).toEqual({ level: 2, points: 88 });
  });

  it("answers level 0 with 100 points to level 1 while nothing is known", async () => {
    expect((await score(await start())).level).toEqual({
      current: 0,
      earlier: 0,
      next: { level: 1, points: 100 },
    });
  });

  it("defaults to the API default day, the previous day before five in the morning", async () => {
    const testApi = await start({
      clock: new FixedClock(THREE_AT_NIGHT_ON_THE_THIRTEENTH),
    });

    expect(await score(testApi)).toMatchObject({
      date: "2026-11-12",
      windowFrom: "2026-10-14",
    });
  });

  it("answers for a past date and for today, and refuses a future date", async () => {
    const testApi = await start();

    expect((await score(testApi, "?date=2026-06-30")).windowFrom).toBe(
      "2026-06-01",
    );
    expect((await score(testApi, "?date=2026-11-13")).date).toBe("2026-11-13");
    expect(await issues(testApi, "/api/score?date=2026-11-14")).toEqual([
      { path: "date", message: "must not be in the future" },
    ]);
  });

  it("refuses a date that is not a calendar date and an unknown parameter", async () => {
    const testApi = await start();

    expect(
      (await issues(testApi, "/api/score?date=2026-02-30")).map(
        (issue) => issue.path,
      ),
    ).toEqual(["date"]);
    expect(
      (await issues(testApi, "/api/score?date=yesterday")).map(
        (issue) => issue.path,
      ),
    ).toEqual(["date"]);
    await request(testApi.server).get("/api/score?day=2026-11-13").expect(400);
  });

  it("keeps the total equal to the sum of the pillars over a year of demo data", async () => {
    const testApi = await startWithDemoData();

    for (let offset = 0; offset <= 360; offset += 9) {
      const date = addDays(TODAY, -offset);
      const text = `${String(date.year)}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
      const body = await score(testApi, `?date=${text}`);

      expect(body.total).toBe(sumOfPillars(body));
      expect(body.total).toBeLessThanOrEqual(1000);
      for (const pillar of body.pillars) {
        expect(pillar.points).toBe(
          pillar.criteria.reduce((sum, criterion) => sum + criterion.points, 0),
        );
        expect(pillar.points).toBeLessThanOrEqual(pillar.maximum);
        for (const criterion of pillar.criteria) {
          expect(criterion.points).toBeLessThanOrEqual(criterion.maximum);
        }
      }
    }
  });

  it("scores the demo habits of today above zero in health, learning and social", async () => {
    const body = await score(await startWithDemoData());

    expect(body.pillars.map((pillar) => pillar.state)).toEqual([
      "tracked",
      "tracked",
      "tracked",
    ]);
    for (const pillar of body.pillars) {
      expect(pillar.points).toBeGreaterThan(0);
    }
    for (const criterion of body.pillars[1]?.criteria ?? []) {
      expect(criterion.points).toBeGreaterThan(0);
    }
  });
});

describe("gym in GET /api/score", () => {
  it("lists six health criteria, gym before home upkeep, with three sessions a week by default", async () => {
    const body = await score(await start());

    expect(
      body.pillars[0]?.criteria.map(({ key, maximum }) => [key, maximum]),
    ).toEqual([
      ["sleep", 70],
      ["alcohol", 70],
      ["running", 65],
      ["weight", 65],
      ["gym", 65],
      ["homeUpkeep", 65],
    ]);
    expect(body.pillars[0]?.criteria.at(-2)?.inputs).toMatchObject({
      count: 0,
      weeklyTarget: 3,
    });
  });

  it("counts a day as a session from three sets, over all its workouts", async () => {
    const body = await score(await start({ gym: await gymOfTheLastWeeks() }));

    expect(pointsByCriterion(body)["gym"]).toBe(10);
    expect(body.total).toBe(10);
  });

  it("follows the gym target set in the goals", async () => {
    const body = await score(
      await start({
        gym: await gymOfTheLastWeeks(),
        goals: new FakeGoalsRepository({
          ...EMPTY_GOALS,
          weeklyGymSessions: 1,
        }),
      }),
    );

    expect(body.pillars[0]?.criteria.at(-2)).toMatchObject({
      key: "gym",
      points: 26,
      inputs: { count: 2, weeklyTarget: 1, cappedCount: 1.714286 },
    });
  });

  it("puts the sessions of each week in the history", async () => {
    const testApi = await start({ gym: await gymOfTheLastWeeks() });

    expect(
      totalsOf(await history(testApi, "2026-10-26", "2026-11-13")),
    ).toEqual([
      { week: "2026-W44", date: "2026-11-01", total: 0 },
      { week: "2026-W45", date: "2026-11-08", total: 5 },
      { week: "2026-W46", date: "2026-11-13", total: 10 },
    ]);
  });
});

describe("GET /api/score/history", () => {
  it("gives one total per ISO week, at its Sunday, and at the end date for the last week: 35 points per outing within the weekly target plus the alcohol criterion", async () => {
    const testApi = await start({
      dayLogs: new FakeDayLogRepository([
        outingDay(unsafeCalendarDate(2026, 11, 1)),
        outingDay(unsafeCalendarDate(2026, 11, 8)),
        outingDay(unsafeCalendarDate(2026, 11, 12)),
        outingDay(unsafeCalendarDate(2026, 11, 13)),
      ]),
    });

    const weeks = await history(testApi, "2026-10-26", "2026-11-12");

    expect(totalsOf(weeks)).toEqual([
      { week: "2026-W44", date: "2026-11-01", total: 63 },
      { week: "2026-W45", date: "2026-11-08", total: 112 },
      { week: "2026-W46", date: "2026-11-12", total: 148 },
    ]);
    expect(
      weeks.weeks.map((week) =>
        week.pillars.map((pillar) => [pillar.key, pillar.points]),
      ),
    ).toEqual([
      [
        ["health", 28],
        ["learning", 0],
        ["social", 35],
      ],
      [
        ["health", 42],
        ["learning", 0],
        ["social", 70],
      ],
      [
        ["health", 43],
        ["learning", 0],
        ["social", 105],
      ],
    ]);
  });

  it("gives the points of each pillar of a week, which add up to its total", async () => {
    const testApi = await startWithDemoData();
    const weeks = await history(testApi, "2026-05-01", "2026-11-13");

    expect(weeks.weeks.length).toBeGreaterThan(20);
    for (const week of weeks.weeks) {
      expect(week.pillars.map((pillar) => pillar.key)).toEqual([
        "health",
        "learning",
        "social",
      ]);
      expect(
        week.pillars.reduce((total, pillar) => total + pillar.points, 0),
      ).toBe(week.total);
    }
  });

  it("recomputes the history with the weekly targets of the goals", async () => {
    const dayLogs = new FakeDayLogRepository([
      outingDay(unsafeCalendarDate(2026, 11, 4), 2),
    ]);
    const withDefaults = await history(
      await start({ dayLogs }),
      "2026-11-02",
      "2026-11-13",
    );
    await api?.app.close();
    const withFourAWeek = await history(
      await start({
        dayLogs,
        goals: new FakeGoalsRepository({ ...EMPTY_GOALS, weeklyOutings: 4 }),
      }),
      "2026-11-02",
      "2026-11-13",
    );

    expect(
      withDefaults.weeks.map((week, index) => [
        week.week,
        week.total - (withFourAWeek.weeks[index]?.total ?? 0),
      ]),
    ).toEqual([
      ["2026-W45", 35],
      ["2026-W46", 35],
    ]);
  });

  it("gives the same total as the score of each date", async () => {
    const testApi = await startWithDemoData();

    const { weeks } = await history(testApi, "2026-09-01", "2026-11-13");

    expect(weeks).toHaveLength(11);
    expect(weeks.at(-1)).toMatchObject({
      week: "2026-W46",
      date: "2026-11-13",
    });
    for (const week of weeks) {
      expect((await score(testApi, `?date=${week.date}`)).total).toBe(
        week.total,
      );
    }
  });

  it("accepts 104 weeks and refuses one more", async () => {
    const testApi = await start();

    const { weeks } = await history(testApi, "2024-11-18", "2026-11-13");

    expect(weeks).toHaveLength(104);
    expect(
      await issues(testApi, "/api/score/history?from=2024-11-17&to=2026-11-13"),
    ).toEqual([
      { path: "to", message: "the range must cover at most 104 weeks" },
    ]);
  });

  it("refuses a reversed range, a future end and a missing bound", async () => {
    const testApi = await start();

    expect(
      await issues(testApi, "/api/score/history?from=2026-11-10&to=2026-11-01"),
    ).toEqual([{ path: "to", message: "must not be before from" }]);
    expect(
      await issues(testApi, "/api/score/history?from=2026-11-01&to=2026-11-14"),
    ).toEqual([{ path: "to", message: "must not be in the future" }]);
    expect(
      (await issues(testApi, "/api/score/history?from=2026-11-01")).map(
        (issue) => issue.path,
      ),
    ).toEqual(["to"]);
  });

  it("refuses ISO weeks as bounds", async () => {
    const testApi = await start();

    await request(testApi.server)
      .get("/api/score/history?from=2026-W40&to=2026-W46")
      .expect(400);
  });
});
