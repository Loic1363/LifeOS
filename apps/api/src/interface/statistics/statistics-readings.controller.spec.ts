import {
  apiErrorResponseSchema,
  statisticsAftermathResponseSchema,
  statisticsBestDaysResponseSchema,
  statisticsDriversResponseSchema,
  statisticsProgressResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testSleep } from "../../../test/garmin-records.js";
import { parseBody } from "../../../test/response-body.js";
import { beers } from "../../../test/score-days.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  TUESDAY_15_DECEMBER,
  drinksLoweringTheNextNight,
} from "../../../test/statistics-series.js";
import { addDays } from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import { DEFAULT_SETTINGS } from "../../domain/settings/settings.js";

const NOON = new Date("2026-12-15T11:00:00Z");
const DAYS = 90;
const TABS = ["drivers", "best-days", "aftermath", "progress"] as const;

let api: TestApi | undefined;

afterEach(async () => {
  vi.unstubAllGlobals();
  await api?.app.close();
  api = undefined;
});

async function start({
  days = DAYS,
  startedDaysAgo = null as number | null,
  language = "en",
} = {}): Promise<TestApi> {
  const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);
  const dateAt = (day: number) => addDays(TUESDAY_15_DECEMBER, day - DAYS + 1);
  const isKept = (_: unknown, day: number) => day >= DAYS - days;
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(
      drinks
        .map((count, day) => ({
          ...emptyDayLog(dateAt(day)),
          mood: (sleepScore[day] ?? 0) > 70 ? 4 : 2,
          drinks: count === null || count === 0 ? [] : [beers(count)],
        }))
        .filter(isKept),
    ),
    settings: new FakeSettingsRepository({
      ...DEFAULT_SETTINGS,
      language,
      statisticsFrom:
        startedDaysAgo === null
          ? null
          : addDays(TUESDAY_15_DECEMBER, -startedDaysAgo),
    }),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON),
    garminRecords: new FakeGarminRecordRepository({
      sleeps: sleepScore
        .map((score, day) => testSleep(dateAt(day), { score }))
        .filter(isKept),
    }),
  });
  return api;
}

async function read(path: string) {
  const { server } = api ?? (await start());
  return request(server)
    .get(`/api/statistics/${path}`)
    .expect(200)
    .expect("Content-Type", /json/);
}

describe("GET /api/statistics/drivers", () => {
  it("answers for the sleep score by default, since the start date", async () => {
    const answer = parseBody(
      await read("drivers"),
      statisticsDriversResponseSchema,
    );

    expect(answer).toMatchObject({
      start: "2026-09-17",
      to: "2026-12-15",
      days: 90,
      state: "enough",
      measure: "sleepScore",
      skipped: ["shortNight"],
    });
    expect(answer.habits[0]).toMatchObject({
      habit: "severalAlcoholicDrinks",
      area: "drinks",
      difference: { clear: true },
    });
    expect(answer.habits[0]?.difference?.text).toMatch(/^−\d+ points$/);
    expect(answer.sentence).toContain(
      "3 or more alcoholic drinks go with a lower sleep score the next night",
    );
  });

  it("gives the same answer twice", async () => {
    const first = await read("drivers?measure=mood");

    expect((await read("drivers?measure=mood")).body).toEqual(first.body);
  });

  it("ignores every day before the start date", async () => {
    await start({ startedDaysAgo: 30 });
    const cut = await read("drivers");
    await api?.app.close();
    await start({ days: 31, startedDaysAgo: 30 });

    expect((await read("drivers")).body).toEqual(cut.body);
  });
});

describe("GET /api/statistics/best-days", () => {
  it("answers for the mood by default, with its groups of days", async () => {
    const answer = parseBody(
      await read("best-days"),
      statisticsBestDaysResponseSchema,
    );

    expect(answer).toMatchObject({
      measure: "mood",
      best: { limit: 4 },
      worst: { limit: 2 },
    });
    expect(answer.series).toHaveLength(21);
    expect(
      answer.series
        .slice(0, 2)
        .map(({ key }) => key)
        .sort(),
    ).toEqual(["alcoholicDrinks", "sleepScore"]);
  });
});

describe("GET /api/statistics/aftermath", () => {
  it("answers one row per outcome, with four moments each", async () => {
    const answer = parseBody(
      await read(
        "aftermath?trigger=anyAlcoholicDrink&outcomes=sleepScore,mood",
      ),
      statisticsAftermathResponseSchema,
    );

    expect(answer.trigger).toBe("anyAlcoholicDrink");
    expect(
      answer.rows.map(({ outcome, cells }) => [outcome, cells.length]),
    ).toEqual([
      ["sleepScore", 4],
      ["mood", 4],
    ]);
    expect(answer.rows[0]?.cells[0]).toMatchObject({
      momentText: "the night that follows",
      difference: { clear: true },
    });
  });
});

describe("GET /api/statistics/progress", () => {
  it("compares every series, grouped by area", async () => {
    const answer = parseBody(
      await read("progress"),
      statisticsProgressResponseSchema,
    );

    expect(answer).toMatchObject({ state: "enough", daysRemaining: 0 });
    expect(answer.areas.flatMap(({ series }) => series)).toHaveLength(22);
  });

  it("says how many days remain after a recent start", async () => {
    await start({ startedDaysAgo: 20 });

    expect(
      parseBody(await read("progress"), statisticsProgressResponseSchema),
    ).toMatchObject({ state: "tooFewDays", daysRemaining: 8, areas: [] });
  });
});

describe("the four readings", () => {
  it.each(TABS)("%s answers without any data", async (tab) => {
    await start({ days: 0 });

    expect((await read(tab)).body).toMatchObject({ state: "noData" });
  });

  it.each(TABS)("%s asks nothing from any other address", async (tab) => {
    await start();
    const outside = vi.fn();
    vi.stubGlobal("fetch", outside);
    await read(tab);

    expect(outside).not.toHaveBeenCalled();
  });

  it.each([
    "drivers?measure=height",
    "drivers?days=30",
    "best-days?measure=steps",
    "aftermath?trigger=cinema",
    "aftermath?outcomes=",
    "aftermath?outcomes=mood,mood",
    "aftermath?outcomes=mood,energy,steps,water,coffee",
  ])("refuse %s", async (path) => {
    const { server } = await start();
    const { error } = parseBody(
      await request(server).get(`/api/statistics/${path}`).expect(400),
      apiErrorResponseSchema,
    );

    expect(error.code).toBe("validation_failed");
  });
});

describe("the language of the sentences", () => {
  it("is the one of the request, whatever is stored", async () => {
    const french = parseBody(
      await read("drivers?language=fr"),
      statisticsDriversResponseSchema,
    );
    const english = parseBody(
      await read("drivers?language=en"),
      statisticsDriversResponseSchema,
    );

    expect(french.sentence).toContain("3 verres d’alcool ou plus vont de pair");
    expect(french.habits[0]?.difference?.text).toMatch(/^−\d+ points$/);
    expect(french.habits[0]?.difference?.intervalText).toMatch(/^de .* à /);
    expect(english.sentence).toContain("3 or more alcoholic drinks go with");
    expect(french.habits.map(({ habit }) => habit)).toEqual(
      english.habits.map(({ habit }) => habit),
    );
  });

  it("is the stored one when the request names none", async () => {
    await start({ language: "fr" });

    for (const tab of TABS) {
      const { sentence } = (await read(tab)).body as { sentence: string };
      expect(sentence, tab).toMatch(
        /pair|Rien n’est|Les jours où|Net après|Mieux|Rien ne va/,
      );
    }
  });

  it("is refused when it is unknown", async () => {
    const { server } = api ?? (await start());
    for (const tab of TABS) {
      await request(server)
        .get(`/api/statistics/${tab}?language=de`)
        .expect(400);
    }
  });
});
