import {
  apiErrorResponseSchema,
  goalsSchema,
  weekProgressResponseSchema,
  weekRangeResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";

const NOON_ON_THE_ELEVENTH = new Date("2026-11-11T12:00:00Z");

const EMPTY_GOALS_BODY = {
  weeklyDrinkLimit: null,
  weeklyAlcoholFreeDays: null,
  weeklyRunningKm: null,
  weeklyEnglishEpisodes: null,
  weeklyEnglishHours: null,
  weeklyPagesRead: null,
  weeklyNewSenses: null,
  weeklyOutings: null,
  weeklyGymSessions: null,
  nightlySleepMinutes: null,
  bedtime: null,
  planStartDate: null,
  planStartWeightKg: null,
  targetWeightKg: null,
  targetWeightDate: null,
  weeklyWeightChangeKg: null,
};

const NO_ALCOHOL_PROGRESS = {
  drinks: 0,
  limitDrinks: null,
  overLimit: null,
  beerMl: 0,
  unitsUsed: 0,
  alcoholFreeDays: 0,
  alcoholFreeDaysTarget: null,
  alcoholFreeWeeksInARow: 0,
};

const NO_WEIGHT_PROGRESS = {
  startWeightKg: null,
  endWeightKg: null,
  changeKg: null,
  targetChangeKg: null,
  differenceKg: null,
};

const NO_FIGURES = {
  drinks: 0,
  beerMl: 0,
  alcoholFreeDays: 0,
  alcoholUnits: 0,
  alcoholicKcal: 0,
  drinksKcal: 0,
  weightChangeKg: null,
  loggedDays: 0,
};

const NO_CHANGES = {
  drinks: 0,
  alcoholUnits: 0,
  alcoholUnitsFraction: null,
  alcoholicKcal: 0,
  drinksKcal: 0,
  weightChangeKg: null,
  loggedDays: 0,
};

let dayLogs: FakeDayLogRepository;
let goals: FakeGoalsRepository;
let clock: FixedClock;
let api: TestApi;

beforeEach(async () => {
  dayLogs = new FakeDayLogRepository();
  goals = new FakeGoalsRepository();
  clock = new FixedClock(NOON_ON_THE_ELEVENTH);
  api = await startTestApi({ dayLogs, goals, clock });
});

afterEach(async () => {
  await api.app.close();
});

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

describe("GET /api/goals", () => {
  it("answers with empty goals while none were set", async () => {
    const response = await request(api.server)
      .get("/api/goals")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, goalsSchema)).toEqual(EMPTY_GOALS_BODY);
  });
});

describe("PUT /api/goals", () => {
  it("stores the goals and answers with them", async () => {
    const sent = {
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
      weeklyRunningKm: 25.5,
      weeklyEnglishEpisodes: 4,
      weeklyEnglishHours: 6.5,
      weeklyPagesRead: 150,
      weeklyNewSenses: 20,
      weeklyOutings: 3,
      weeklyGymSessions: 4,
      nightlySleepMinutes: 465,
      bedtime: "23:15",
      planStartDate: "2026-09-01",
      planStartWeightKg: 101,
      targetWeightKg: 78.5,
      targetWeightDate: "2027-03-31",
      weeklyWeightChangeKg: -0.35,
    };

    const response = await request(api.server)
      .put("/api/goals")
      .send(sent)
      .expect(200);

    expect(parseBody(response, goalsSchema)).toEqual(sent);
    expect(
      parseBody(await request(api.server).get("/api/goals"), goalsSchema),
    ).toEqual(sent);
  });

  it("accepts an empty body as goals where nothing is set", async () => {
    const response = await request(api.server)
      .put("/api/goals")
      .send({})
      .expect(200);

    expect(parseBody(response, goalsSchema)).toEqual(EMPTY_GOALS_BODY);
  });

  it("replaces the goals instead of adding to them", async () => {
    await request(api.server)
      .put("/api/goals")
      .send({ weeklyDrinkLimit: 7, targetWeightKg: 78.5 })
      .expect(200);

    const response = await request(api.server)
      .put("/api/goals")
      .send({ weeklyDrinkLimit: 4 })
      .expect(200);

    expect(parseBody(response, goalsSchema)).toEqual({
      ...EMPTY_GOALS_BODY,
      weeklyDrinkLimit: 4,
    });
  });

  it("accepts a target date in the future", async () => {
    await request(api.server)
      .put("/api/goals")
      .send({ targetWeightDate: "2099-12-31" })
      .expect(200);
  });

  it("reports one message per field that is wrong", async () => {
    const response = await request(api.server)
      .put("/api/goals")
      .send({
        weeklyDrinkLimit: 51,
        weeklyAlcoholFreeDays: 8,
        weeklyRunningKm: 301,
        weeklyEnglishEpisodes: 0,
        weeklyEnglishHours: 0.4,
        weeklyPagesRead: 2001,
        weeklyNewSenses: 0.5,
        weeklyOutings: 15,
        weeklyGymSessions: 8,
        nightlySleepMinutes: 470,
        bedtime: "25:00",
        planStartWeightKg: 5,
        targetWeightKg: 10,
        weeklyWeightChangeKg: 9,
      })
      .expect(400);

    expect(issuesOf(response).map((issue) => issue.path)).toEqual([
      "weeklyDrinkLimit",
      "weeklyAlcoholFreeDays",
      "weeklyRunningKm",
      "weeklyEnglishEpisodes",
      "weeklyEnglishHours",
      "weeklyPagesRead",
      "weeklyNewSenses",
      "weeklyOutings",
      "weeklyGymSessions",
      "nightlySleepMinutes",
      "bedtime",
      "planStartWeightKg",
      "targetWeightKg",
      "weeklyWeightChangeKg",
    ]);
  });

  it("refuses a target date that is not after the plan start date", async () => {
    const response = await request(api.server)
      .put("/api/goals")
      .send({ planStartDate: "2026-09-01", targetWeightDate: "2026-09-01" })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "targetWeightDate", message: "must be after planStartDate" },
    ]);
  });

  it("accepts a plan start date in the past with a later target date", async () => {
    await request(api.server)
      .put("/api/goals")
      .send({ planStartDate: "2026-09-01", targetWeightDate: "2027-06-30" })
      .expect(200);
  });

  it("refuses a target date that does not exist", async () => {
    const response = await request(api.server)
      .put("/api/goals")
      .send({ targetWeightDate: "2027-02-30" })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      {
        path: "targetWeightDate",
        message: "must be an existing calendar date",
      },
    ]);
  });
});

describe("GET /api/weeks/:isoWeek", () => {
  it("answers with an empty progress for a week nothing was written in", async () => {
    const response = await request(api.server)
      .get("/api/weeks/2026-W46")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, weekProgressResponseSchema)).toEqual({
      isoWeek: "2026-W46",
      from: "2026-11-09",
      to: "2026-11-15",
      loggedDays: 0,
      alcohol: NO_ALCOHOL_PROGRESS,
      weight: NO_WEIGHT_PROGRESS,
      drinksEnergy: {
        kcal: 0,
        bodyWeightKg: 0,
        alcoholicKcal: 0,
        alcoholicBodyWeightKg: 0,
        sugaryKcal: 0,
      },
      comparison: {
        from: "2026-11-09",
        to: "2026-11-11",
        days: 3,
        complete: false,
        current: NO_FIGURES,
        previous: {
          isoWeek: "2026-W45",
          from: "2026-11-02",
          to: "2026-11-04",
          ...NO_FIGURES,
        },
        changes: NO_CHANGES,
      },
    });
  });

  it("gives the energy of the drinks of the week and its body weight", async () => {
    await request(api.server)
      .put("/api/days/2026-11-09")
      .send({ drinks: [{ type: "beer", quantity: 2 }] })
      .expect(200);

    const body = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(body.drinksEnergy.kcal).toBeCloseTo(430, 9);
    expect(body.drinksEnergy.bodyWeightKg).toBe(0.055844);
  });

  it("compares the week in progress through today with the same days of the previous week", async () => {
    await request(api.server)
      .put("/api/days/2026-11-03")
      .send({ drinks: [{ type: "beer", quantity: 2 }] })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-06")
      .send({ drinks: [{ type: "beer", quantity: 5 }] })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-10")
      .send({ drinks: [{ type: "beer", quantity: 1 }] })
      .expect(200);

    const { comparison } = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(comparison.to).toBe("2026-11-11");
    expect(comparison.previous.to).toBe("2026-11-04");
    expect(comparison.current.alcoholUnits).toBeCloseTo(1.9725, 9);
    expect(comparison.previous.alcoholUnits).toBeCloseTo(3.945, 9);
    expect(comparison.changes.alcoholUnits).toBeCloseTo(-1.9725, 9);
    expect(comparison.changes.alcoholUnitsFraction).toBeCloseTo(-0.5, 9);
    expect(comparison.changes.drinksKcal).toBeCloseTo(-215, 9);
    expect(comparison.changes.loggedDays).toBe(0);
  });

  it("compares the week in progress through the day it is given", async () => {
    await request(api.server)
      .put("/api/days/2026-11-03")
      .send({ drinks: [{ type: "beer", quantity: 2 }] })
      .expect(200);

    const { comparison } = parseBody(
      await request(api.server)
        .get("/api/weeks/2026-W46?through=2026-11-09")
        .expect(200),
      weekProgressResponseSchema,
    );

    expect(comparison).toMatchObject({
      from: "2026-11-09",
      to: "2026-11-09",
      days: 1,
      complete: false,
    });
    expect(comparison.previous.to).toBe("2026-11-02");
    expect(comparison.previous.alcoholUnits).toBe(0);
  });

  it("compares a complete week with the complete previous week, whatever day is given", async () => {
    const { comparison } = parseBody(
      await request(api.server)
        .get("/api/weeks/2026-W45?through=2026-11-03")
        .expect(200),
      weekProgressResponseSchema,
    );

    expect(comparison).toMatchObject({
      from: "2026-11-02",
      to: "2026-11-08",
      days: 7,
      complete: true,
    });
    expect(comparison.previous).toMatchObject({
      isoWeek: "2026-W44",
      from: "2026-10-26",
      to: "2026-11-01",
    });
  });

  it("refuses a day to compare through that is outside the week", async () => {
    const response = await request(api.server)
      .get("/api/weeks/2026-W46?through=2026-11-08")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "through", message: "must be a day of the week" },
    ]);
  });

  it("refuses a day to compare through that is in the future", async () => {
    const response = await request(api.server)
      .get("/api/weeks/2026-W46?through=2026-11-12")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "through", message: "must not be in the future" },
    ]);
  });

  it("counts the drinks of the week against the limit and the alcohol-free days against the target", async () => {
    await request(api.server)
      .put("/api/goals")
      .send({ weeklyDrinkLimit: 2, weeklyAlcoholFreeDays: 5 })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-09")
      .send({ drinks: [{ type: "beer", quantity: 2 }] })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-10")
      .send({ weightKg: 82, drinks: [{ type: "soda", quantity: 1 }] })
      .expect(200);

    const body = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(body.alcohol).toEqual({
      drinks: 2,
      limitDrinks: 2,
      overLimit: false,
      beerMl: 1000,
      unitsUsed: 3.945,
      alcoholFreeDays: 1,
      alcoholFreeDaysTarget: 5,
      alcoholFreeWeeksInARow: 0,
    });
    expect(body.drinksEnergy).toEqual({
      kcal: 569.92,
      bodyWeightKg: 0.074016,
      alcoholicKcal: 430,
      alcoholicBodyWeightKg: 0.055844,
      sugaryKcal: 139.92,
    });
    expect(body.loggedDays).toBe(2);
  });

  it("reports a week over its drink limit", async () => {
    await request(api.server)
      .put("/api/goals")
      .send({ weeklyDrinkLimit: 2 })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-09")
      .send({ drinks: [{ type: "beer", quantity: 2, sizeMl: 330 }] })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-10")
      .send({ drinks: [{ type: "wine", quantity: 1 }] })
      .expect(200);

    const { alcohol } = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(alcohol).toMatchObject({
      drinks: 3,
      limitDrinks: 2,
      overLimit: true,
      beerMl: 660,
    });
  });

  it("counts the alcohol-free weeks in a row back to the last drink, beyond the previous week", async () => {
    await request(api.server)
      .put("/api/days/2026-10-18")
      .send({ drinks: [{ type: "beer", quantity: 1 }] })
      .expect(200);
    for (const date of [
      "2026-10-20",
      "2026-10-28",
      "2026-11-05",
      "2026-11-10",
    ]) {
      await request(api.server)
        .put(`/api/days/${date}`)
        .send({ weightKg: 82 })
        .expect(200);
    }

    const week = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );
    const range = parseBody(
      await request(api.server)
        .get("/api/weeks?from=2026-W45&to=2026-W46")
        .expect(200),
      weekRangeResponseSchema,
    );

    expect(week.alcohol.alcoholFreeWeeksInARow).toBe(4);
    expect(
      range.weeks.map((entry) => entry.alcohol.alcoholFreeWeeksInARow),
    ).toEqual([3, 4]);
    expect(week.weight.startWeightKg).toBe(82);
  });

  it("stops the alcohol-free weeks in a row at a week without a logged day", async () => {
    for (const date of ["2026-10-20", "2026-11-05", "2026-11-10"]) {
      await request(api.server)
        .put(`/api/days/${date}`)
        .send({ weightKg: 82 })
        .expect(200);
    }

    const { alcohol } = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(alcohol.alcoholFreeWeeksInARow).toBe(2);
  });

  it("compares the weight change of the week with the weekly target", async () => {
    await request(api.server)
      .put("/api/goals")
      .send({ weeklyWeightChangeKg: -0.5 })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-08")
      .send({ weightKg: 83 })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-11")
      .send({ weightKg: 82.2 })
      .expect(200);

    const body = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(body.weight.startWeightKg).toBe(83);
    expect(body.weight.endWeightKg).toBe(82.2);
    expect(body.weight.changeKg).toBeCloseTo(-0.8, 9);
    expect(body.weight.targetChangeKg).toBe(-0.5);
    expect(body.weight.differenceKg).toBeCloseTo(-0.3, 9);
  });

  it("measures the weight change of the week between real weigh-ins, whatever was estimated", async () => {
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 5)),
      weightKg: 84,
    });
    for (const [day, weightKg] of [
      [7, 83.6],
      [8, 83.3],
      [9, 83.1],
    ] as const) {
      await dayLogs.save({
        ...emptyDayLog(unsafeCalendarDate(2026, 11, day)),
        weightKg,
        weightEstimated: true,
      });
    }
    await request(api.server)
      .put("/api/days/2026-11-11")
      .send({ weightKg: 82.2 })
      .expect(200);

    const body = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(body.weight.startWeightKg).toBe(84);
    expect(body.weight.endWeightKg).toBe(82.2);
    expect(body.weight.changeKg).toBeCloseTo(-1.8, 9);
    expect(body.comparison.current.weightChangeKg).toBeCloseTo(-1.8, 9);
  });

  it("starts the week from a real weigh-in older than the loaded days, not from an estimate", async () => {
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2025, 6, 1)),
      weightKg: 90,
    });
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2025, 6, 3)),
      weightKg: 89.5,
      weightEstimated: true,
    });
    await request(api.server)
      .put("/api/days/2026-11-11")
      .send({ weightKg: 82.2 })
      .expect(200);

    const body = parseBody(
      await request(api.server).get("/api/weeks/2026-W46").expect(200),
      weekProgressResponseSchema,
    );

    expect(body.weight.startWeightKg).toBe(90);
    expect(body.comparison.current.weightChangeKg).toBeCloseTo(-7.8, 9);
  });

  it("answers for week 53 of a year that has one", async () => {
    clock.moveTo(new Date("2026-12-30T12:00:00Z"));

    const response = await request(api.server)
      .get("/api/weeks/2026-W53")
      .expect(200);

    expect(parseBody(response, weekProgressResponseSchema)).toMatchObject({
      isoWeek: "2026-W53",
      from: "2026-12-28",
      to: "2027-01-03",
    });
  });

  it("refuses week 53 of a year that has 52 weeks", async () => {
    const response = await request(api.server)
      .get("/api/weeks/2025-W53")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      {
        path: "isoWeek",
        message: "must be an existing ISO week: 2025 has 52 weeks",
      },
    ]);
  });

  it("refuses a malformed week", async () => {
    const response = await request(api.server)
      .get("/api/weeks/2026-46")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "isoWeek", message: "must be an ISO week in YYYY-Www format" },
    ]);
  });

  it("answers for the week that holds today", async () => {
    await request(api.server).get("/api/weeks/2026-W46").expect(200);
  });

  it("refuses a week that starts after today", async () => {
    const response = await request(api.server)
      .get("/api/weeks/2026-W47")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "isoWeek", message: "must not start in the future" },
    ]);
  });
});

describe("GET /api/weeks?from=&to=", () => {
  it("answers with one progress per week, oldest first", async () => {
    await request(api.server)
      .put("/api/days/2026-10-28")
      .send({ weightKg: 83, drinks: [{ type: "beer", quantity: 2 }] })
      .expect(200);
    await request(api.server)
      .put("/api/days/2026-11-05")
      .send({ weightKg: 82.4 })
      .expect(200);

    const { weeks } = parseBody(
      await request(api.server)
        .get("/api/weeks?from=2026-W44&to=2026-W46")
        .expect(200)
        .expect("Content-Type", /json/),
      weekRangeResponseSchema,
    );

    expect(weeks.map((week) => week.isoWeek)).toEqual([
      "2026-W44",
      "2026-W45",
      "2026-W46",
    ]);
    expect(weeks[0]?.alcohol.unitsUsed).toBeCloseTo(3.945, 9);
    expect(weeks[0]?.drinksEnergy.kcal).toBeCloseTo(430, 9);
    expect(weeks[1]?.weight.changeKg).toBeCloseTo(-0.6, 9);
    expect(weeks[1]?.comparison.previous.alcoholUnits).toBeCloseTo(3.945, 9);
    expect(weeks[1]?.comparison.complete).toBe(true);
    expect(weeks[2]?.comparison).toMatchObject({
      to: "2026-11-11",
      days: 3,
      complete: false,
    });
  });

  it("answers with a single week when both bounds are the same", async () => {
    const { weeks } = parseBody(
      await request(api.server)
        .get("/api/weeks?from=2026-W46&to=2026-W46")
        .expect(200),
      weekRangeResponseSchema,
    );

    expect(weeks).toHaveLength(1);
  });

  it("crosses a year that has 53 weeks", async () => {
    clock.moveTo(new Date("2027-01-06T12:00:00Z"));

    const { weeks } = parseBody(
      await request(api.server)
        .get("/api/weeks?from=2026-W52&to=2027-W01")
        .expect(200),
      weekRangeResponseSchema,
    );

    expect(weeks.map((week) => week.isoWeek)).toEqual([
      "2026-W52",
      "2026-W53",
      "2027-W01",
    ]);
  });

  it("accepts 104 weeks and refuses 105", async () => {
    const accepted = parseBody(
      await request(api.server)
        .get("/api/weeks?from=2024-W47&to=2026-W46")
        .expect(200),
      weekRangeResponseSchema,
    );
    const refused = await request(api.server)
      .get("/api/weeks?from=2024-W46&to=2026-W46")
      .expect(400);

    expect(accepted.weeks).toHaveLength(104);
    expect(issuesOf(refused)).toEqual([
      { path: "to", message: "the range must cover at most 104 weeks" },
    ]);
  });

  it("refuses a range that ends before it starts", async () => {
    const response = await request(api.server)
      .get("/api/weeks?from=2026-W46&to=2026-W45")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "must not be before from" },
    ]);
  });

  it("refuses a range that ends on a week starting after today", async () => {
    const response = await request(api.server)
      .get("/api/weeks?from=2026-W46&to=2026-W47")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "must not start in the future" },
    ]);
  });

  it("refuses a missing bound and a week that does not exist", async () => {
    const missing = await request(api.server)
      .get("/api/weeks?from=2026-W46")
      .expect(400);
    const unknown = await request(api.server)
      .get("/api/weeks?from=2025-W53&to=2026-W46")
      .expect(400);

    expect(issuesOf(missing).map((issue) => issue.path)).toEqual(["to"]);
    expect(issuesOf(unknown)).toEqual([
      {
        path: "from",
        message: "must be an existing ISO week: 2025 has 52 weeks",
      },
    ]);
  });
});
