import {
  apiErrorResponseSchema,
  statisticsInsightsResponseSchema,
  statisticsStartResponseSchema,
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

let api: TestApi | undefined;
let settings = new FakeSettingsRepository();

afterEach(async () => {
  vi.unstubAllGlobals();
  await api?.app.close();
  api = undefined;
  settings = new FakeSettingsRepository();
});

async function start(withData = true): Promise<TestApi> {
  const { drinks, sleepScore } = drinksLoweringTheNextNight(
    withData ? DAYS : 0,
  );
  const dateAt = (day: number) => addDays(TUESDAY_15_DECEMBER, day - DAYS + 1);
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(
      drinks.map((count, day) => ({
        ...emptyDayLog(dateAt(day)),
        mood: 3,
        drinks: count === null || count === 0 ? [] : [beers(count)],
      })),
    ),
    settings,
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON),
    garminRecords: new FakeGarminRecordRepository({
      sleeps: sleepScore.map((score, day) => testSleep(dateAt(day), { score })),
    }),
  });
  return api;
}

async function insights(query = "") {
  const { server } = api ?? (await start());
  return parseBody(
    await request(server)
      .get(`/api/statistics/insights${query}`)
      .expect(200)
      .expect("Content-Type", /json/),
    statisticsInsightsResponseSchema,
  );
}

describe("GET /api/statistics/insights", () => {
  it("answers since the start date when nothing is asked", async () => {
    const answer = await insights();

    expect(answer).toMatchObject({
      asked: null,
      days: 90,
      start: "2026-09-17",
      from: "2026-09-17",
      to: "2026-12-15",
      readiness: { state: "enough" },
    });
    expect(answer.links[0]).toMatchObject({
      first: "alcoholicDrinks",
      second: "sleepScore",
      direction: "opposite",
      delay: "nextNight",
      text: "More alcoholic drinks go with a lower sleep score",
      delayText: "the next night",
    });
  });

  it("gives every series its area, its unit, its days and its weekdays", async () => {
    const answer = await insights("?days=30");
    const sleep = answer.series.find((series) => series.key === "sleepScore");

    expect(answer.series).toHaveLength(22);
    expect(sleep).toMatchObject({ area: "sleep", unit: "score" });
    expect(sleep?.values).toHaveLength(30);
    expect(sleep?.averages).toBeNull();
    expect(sleep?.weekdays.map((weekday) => weekday.days)).toEqual([
      5, 5, 4, 4, 4, 4, 4,
    ]);
  });

  it("never reaches before the start date, and says what was asked", async () => {
    expect(await insights("?days=365")).toMatchObject({
      asked: 365,
      days: 90,
      start: "2026-09-17",
      from: "2026-09-17",
    });
  });

  it("adds the averages at 365 days", async () => {
    settings = new FakeSettingsRepository({
      ...DEFAULT_SETTINGS,
      statisticsFrom: addDays(TUESDAY_15_DECEMBER, -500),
    });
    const answer = await insights("?days=365");

    expect(
      answer.series.every(
        ({ values, averages }) =>
          values.length === 365 && averages?.length === 365,
      ),
    ).toBe(true);
  });

  it("answers without any data", async () => {
    await start(false);
    const answer = await insights();

    expect(answer.links).toEqual([]);
    expect(answer.sentences).toMatchObject({ day: null, week: null });
    expect(answer.readiness.state).toBe("noData");
  });

  it("asks nothing from any other address", async () => {
    await start();
    const outside = vi.fn();
    vi.stubGlobal("fetch", outside);
    await insights("?days=365");

    expect(outside).not.toHaveBeenCalled();
  });

  it.each(["days=60", "days=", "days=abc", "date=2026-12-15"])(
    "refuses %s",
    async (query) => {
      const { server } = await start();
      const { error } = parseBody(
        await request(server)
          .get(`/api/statistics/insights?${query}`)
          .expect(400),
        apiErrorResponseSchema,
      );

      expect(error.code).toBe("validation_failed");
    },
  );
});

describe("/api/statistics/start", () => {
  async function read() {
    const { server } = api ?? (await start());
    return parseBody(
      await request(server).get("/api/statistics/start").expect(200),
      statisticsStartResponseSchema,
    );
  }

  async function change(date: unknown, status: number) {
    const { server } = api ?? (await start());
    return request(server)
      .put("/api/statistics/start")
      .send({ date })
      .expect(status);
  }

  it("starts on the first day with an entry while no date is chosen", async () => {
    expect(await read()).toEqual({
      chosen: null,
      firstDay: "2026-09-17",
      from: "2026-09-17",
    });
  });

  it("keeps a chosen date, earlier or later than the first entry, then goes back", async () => {
    const later = parseBody(
      await change("2026-11-25", 200),
      statisticsStartResponseSchema,
    );

    expect(later).toEqual({
      chosen: "2026-11-25",
      firstDay: "2026-09-17",
      from: "2026-11-25",
    });
    expect(await insights()).toMatchObject({ days: 21, from: "2026-11-25" });
    await change("2026-01-01", 200);
    expect((await read()).from).toBe("2026-01-01");
    await change(null, 200);
    expect((await read()).from).toBe("2026-09-17");
  });

  it("leaves the theme, the style and the language as they are", async () => {
    settings = new FakeSettingsRepository({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
      drinksLayout: "sidebar",
      statisticsFrom: null,
    });
    await change("2026-11-25", 200);

    expect(await settings.load()).toMatchObject({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
    });
  });

  it.each(["2026-12-16", "1999-12-31", "2026-02-30", "25/11/2026", "", 5])(
    "refuses %s and keeps the current date",
    async (date) => {
      const { error } = parseBody(
        await change(date, 400),
        apiErrorResponseSchema,
      );

      expect(error.issues.map((issue) => issue.path)).toEqual(["date"]);
      expect((await read()).chosen).toBeNull();
    },
  );
});
