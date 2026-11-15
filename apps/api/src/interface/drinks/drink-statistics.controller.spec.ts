import {
  apiErrorResponseSchema,
  drinkStatisticsResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const NOON_ON_THE_THIRTEENTH = new Date("2026-11-13T12:00:00Z");

const BEER = { type: "beer", sizeMl: 500, quantity: 1 };
const WATER = { type: "water", quantity: 4 };

let api: TestApi;

beforeEach(async () => {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON_ON_THE_THIRTEENTH),
  });
});

afterEach(async () => {
  await api.app.close();
});

async function logDrinks(date: string, drinks: object[]): Promise<void> {
  await request(api.server)
    .put(`/api/days/${date}`)
    .send({ drinks })
    .expect(200);
}

async function statisticsOn(date: string) {
  return parseBody(
    await request(api.server)
      .get(`/api/drink-statistics/${date}`)
      .expect(200)
      .expect("Content-Type", /json/),
    drinkStatisticsResponseSchema,
  );
}

describe("GET /api/drink-statistics/:date", () => {
  it("answers with empty statistics when nothing was logged", async () => {
    expect(await statisticsOn("2026-11-13")).toEqual({
      date: "2026-11-13",
      lastAlcoholicDrink: null,
      month: {
        from: "2026-11-01",
        to: "2026-11-13",
        loggedDays: 0,
        alcoholFreeDays: 0,
        alcoholicDrinks: 0,
        alcoholUnits: 0,
        alcoholicKcal: 0,
        alcoholicBodyWeightKg: 0,
        sugaryKcal: 0,
        sugaryBodyWeightKg: 0,
      },
      previousMonth: {
        from: "2026-10-01",
        to: "2026-10-13",
        alcoholicDrinks: 0,
        alcoholUnits: 0,
      },
      changes: {
        alcoholicDrinks: 0,
        alcoholicDrinksFraction: null,
        alcoholUnits: 0,
        alcoholUnitsFraction: null,
      },
      beerSinceNewYear: {
        from: "2026-01-01",
        to: "2026-11-13",
        kcal: 0,
        bodyWeightKg: 0,
      },
      weightImpact: { monthKg: 0, withoutAlcohol: null, nextMonth: null },
    });
  });

  it("gives the impact of alcohol on weight: the month, the change without it and next month", async () => {
    await request(api.server)
      .put("/api/days/2026-10-20")
      .send({ weightKg: 90 })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-12")
      .send({ weightKg: 89.1, drinks: [{ ...BEER, quantity: 11 }] })
      .expect(200);
    for (const day of ["03", "04", "05", "06", "07"]) {
      await logDrinks(`2026-11-${day}`, [WATER]);
    }

    expect((await statisticsOn("2026-11-13")).weightImpact).toEqual({
      monthKg: 0.3,
      withoutAlcohol: { actualChangeKg: -0.9, withoutAlcoholChangeKg: -1.2 },
      nextMonth: { kg: 1.4, days: 31 },
    });
  });

  it("gives the alcohol of the month against the same days of the previous month", async () => {
    await logDrinks("2025-12-31", [BEER]);
    await logDrinks("2026-10-02", [BEER, BEER]);
    await logDrinks("2026-10-20", [BEER]);
    await logDrinks("2026-11-02", [BEER]);
    await logDrinks("2026-11-05", [WATER]);
    await logDrinks("2026-11-06", [WATER]);

    const statistics = await statisticsOn("2026-11-13");

    expect(statistics.lastAlcoholicDrink).toEqual({
      date: "2026-11-02",
      daysSince: 11,
    });
    expect(statistics.month).toMatchObject({
      loggedDays: 3,
      alcoholFreeDays: 2,
      alcoholicDrinks: 1,
      alcoholUnits: 1.9725,
      alcoholicKcal: 215,
      alcoholicBodyWeightKg: 0.027922,
    });
    expect(statistics.previousMonth.alcoholUnits).toBe(3.945);
    expect(statistics.previousMonth.alcoholicDrinks).toBe(2);
    expect(statistics.changes).toEqual({
      alcoholicDrinks: -1,
      alcoholicDrinksFraction: -0.5,
      alcoholUnits: -1.9725,
      alcoholUnitsFraction: -0.5,
    });
    expect(statistics.beerSinceNewYear).toMatchObject({
      kcal: 860,
      bodyWeightKg: 0.111688,
    });
  });

  it("finds a last drink older than the months it compares", async () => {
    await logDrinks("2025-06-14", [BEER]);

    expect((await statisticsOn("2026-11-13")).lastAlcoholicDrink).toEqual({
      date: "2025-06-14",
      daysSince: 517,
    });
  });

  it("refuses a day in the future or that is not a date", async () => {
    const future = await request(api.server)
      .get("/api/drink-statistics/2026-11-14")
      .expect(400);
    const invalid = await request(api.server)
      .get("/api/drink-statistics/yesterday")
      .expect(400);

    expect(
      parseBody(future, apiErrorResponseSchema).error.issues.map(
        (issue) => issue.path,
      ),
    ).toEqual(["date"]);
    expect(parseBody(invalid, apiErrorResponseSchema).error.code).toBe(
      "validation_failed",
    );
  });
});
