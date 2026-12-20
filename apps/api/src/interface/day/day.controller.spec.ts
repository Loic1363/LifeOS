import {
  apiErrorResponseSchema,
  dayRangeResponseSchema,
  dayResponseSchema,
  defaultDayResponseSchema,
  streakResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { bodyOf, parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";

const NOON_ON_THE_ELEVENTH = new Date("2026-11-11T12:00:00Z");
const TODAY = "2026-11-11";
const YESTERDAY = "2026-11-10";
const TOMORROW = "2026-11-12";

const NO_VOLUME = { water: 0, soda: 0, beer: 0, wine: 0, spirits: 0 };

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

function pathsOf(response: request.Response): readonly string[] {
  return issuesOf(response).map((issue) => issue.path);
}

describe("GET /api/days/:date", () => {
  it("answers with an empty day, not 404, for a day nothing was written in", async () => {
    const response = await request(api.server)
      .get(`/api/days/${YESTERDAY}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, dayResponseSchema)).toEqual({
      date: YESTERDAY,
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: { beer: [], wine: [], spirits: [] },
      outings: [],
      mood: null,
      energy: null,
      memo: null,
      logged: false,
      totals: {
        volumeMlByType: NO_VOLUME,
        coffeeCups: 0,
        alcoholicDrinks: 0,
        alcoholicDrinksByType: { beer: 0, wine: 0, spirits: 0 },
        alcoholGrams: 0,
        alcoholUnits: 0,
        drinksKcal: 0,
        drinksBodyWeightKg: 0,
        alcoholicKcal: 0,
        sugaryKcal: 0,
      },
    });
  });

  it("answers with the stored day and its computed values", async () => {
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 10)),
      weightKg: 82.45,
      drinks: [
        { type: "beer", sizeMl: 500, quantity: 3, abvPercent: 5 },
        { type: "coffee", sizeMl: null, quantity: 2, abvPercent: null },
      ],
      outings: [
        {
          description: "Shopping at Rive Gauche",
          startMinute: 780,
          endMinute: 960,
          people: ["Romain"],
        },
        {
          description: "Concert",
          startMinute: 1200,
          endMinute: 1500,
          people: [],
        },
      ],
      mood: 4,
      energy: 2,
      memo: "Loud and good.",
    });

    const body = parseBody(
      await request(api.server).get(`/api/days/${YESTERDAY}`).expect(200),
      dayResponseSchema,
    );

    expect(body).toMatchObject({
      date: YESTERDAY,
      weightKg: 82.45,
      drinks: [
        { type: "beer", sizeMl: 500, quantity: 3, abvPercent: 5 },
        { type: "coffee", sizeMl: null, quantity: 2, abvPercent: null },
      ],
      outings: [
        {
          description: "Shopping at Rive Gauche",
          start: "13:00",
          end: "16:00",
          endsNextDay: false,
          people: ["Romain"],
        },
        {
          description: "Concert",
          start: "20:00",
          end: "01:00",
          endsNextDay: true,
          people: [],
        },
      ],
      mood: 4,
      energy: 2,
      memo: "Loud and good.",
      logged: true,
    });
    expect(body.totals.coffeeCups).toBe(2);
    expect(body.totals.volumeMlByType.beer).toBe(1500);
    expect(body.totals.alcoholUnits).toBeCloseTo(5.9175, 9);
    expect(body.totals.alcoholicKcal).toBeCloseTo(645, 6);
    expect(body.totals.sugaryKcal).toBe(0);
    expect(body.totals.alcoholicDrinks).toBe(3);
    expect(body.totals.alcoholicDrinksByType).toEqual({
      beer: 3,
      wine: 0,
      spirits: 0,
    });
  });

  it("refuses a malformed date with a message on the field", async () => {
    const response = await request(api.server)
      .get("/api/days/11-11-2026")
      .expect(400)
      .expect("Content-Type", /json/);

    expect(parseBody(response, apiErrorResponseSchema)).toEqual({
      error: {
        code: "validation_failed",
        message: "The request is invalid",
        issues: [
          {
            path: "date",
            message: "must be a calendar date in YYYY-MM-DD format",
          },
        ],
      },
    });
  });

  it("refuses a date that does not exist", async () => {
    const response = await request(api.server)
      .get("/api/days/2026-02-30")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "date", message: "must be an existing calendar date" },
    ]);
  });

  it("refuses a date in the future", async () => {
    const response = await request(api.server)
      .get(`/api/days/${TOMORROW}`)
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "date", message: "must not be in the future" },
    ]);
  });

  it("accepts today", async () => {
    await request(api.server).get(`/api/days/${TODAY}`).expect(200);
  });
});

describe("PUT /api/days/:date", () => {
  it("stores a day, applies the drink defaults and answers with it", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        weightKg: 82.45,
        drinks: [{ type: "beer", quantity: 3 }],
        outings: [{ description: "  Concert  ", start: "20:00" }],
        mood: 4,
        energy: 2,
        memo: "  Loud and good.  ",
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema)).toMatchObject({
      date: YESTERDAY,
      weightKg: 82.45,
      drinks: [{ type: "beer", sizeMl: 500, quantity: 3, abvPercent: 5 }],
      outings: [
        {
          description: "Concert",
          start: "20:00",
          end: null,
          endsNextDay: false,
          people: [],
        },
      ],
      memo: "Loud and good.",
      logged: true,
    });
    expect(dayLogs.size).toBe(1);
  });

  it("gives the same answer when the same day is sent twice", async () => {
    const body = { weightKg: 80, drinks: [{ type: "coffee", quantity: 2 }] };

    const first = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send(body)
      .expect(200);
    const second = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send(body)
      .expect(200);

    expect(bodyOf(second)).toEqual(bodyOf(first));
    expect(dayLogs.size).toBe(1);
  });

  it("replaces the day instead of adding to it", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ weightKg: 80, mood: 3 })
      .expect(200);

    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ energy: 5 })
      .expect(200);

    expect(parseBody(response, dayResponseSchema)).toMatchObject({
      weightKg: null,
      mood: null,
      energy: 5,
    });
  });

  it("accepts an empty body as a day where nothing is set", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({})
      .expect(200);

    expect(parseBody(response, dayResponseSchema)).toMatchObject({
      logged: false,
      drinks: [],
    });
    expect(dayLogs.size).toBe(0);
  });

  it("accepts the day it just answered as a new request", async () => {
    const first = parseBody(
      await request(api.server)
        .put(`/api/days/${YESTERDAY}`)
        .send({
          weightKg: 82.45,
          drinks: [{ type: "wine", quantity: 2, abvPercent: 13.5 }],
          drinkTimes: { wine: ["2026-11-10T21:15:00.000Z"] },
          outings: [
            {
              description: "Concert",
              start: "22:00",
              end: "02:30",
              people: ["Sarah", "Romain"],
            },
          ],
          mood: 4,
        })
        .expect(200),
      dayResponseSchema,
    );

    const second = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        weightKg: first.weightKg,
        drinks: first.drinks,
        drinkTimes: first.drinkTimes,
        outings: first.outings.map(({ description, start, end, people }) => ({
          description,
          start,
          end,
          people,
        })),
        mood: first.mood,
        energy: first.energy,
        memo: first.memo,
      })
      .expect(200);

    expect(first.drinkTimes.wine).toEqual(["2026-11-10T21:15:00.000Z"]);
    expect(first.outings[0]?.endsNextDay).toBe(true);
    expect(parseBody(second, dayResponseSchema)).toEqual(first);
  });

  it("holds several outings on one day, with their times and people, in order", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        outings: [
          {
            description: "Shopping at Rive Gauche",
            start: "13:00",
            end: "16:00",
            people: ["Romain"],
          },
          { description: "Date at the botanical garden" },
          {
            description: "Bar with friends",
            start: "22:00",
            end: "01:30",
            people: ["Romain", "Sarah"],
          },
        ],
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema)).toMatchObject({
      logged: true,
      outings: [
        {
          description: "Shopping at Rive Gauche",
          start: "13:00",
          end: "16:00",
          endsNextDay: false,
          people: ["Romain"],
        },
        {
          description: "Date at the botanical garden",
          start: null,
          end: null,
          endsNextDay: false,
          people: [],
        },
        {
          description: "Bar with friends",
          start: "22:00",
          end: "01:30",
          endsNextDay: true,
          people: ["Romain", "Sarah"],
        },
      ],
    });
  });

  it("keeps an outing that ends after midnight on the day it starts", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        outings: [{ description: "Concert", start: "22:00", end: "02:30" }],
      })
      .expect(200);

    const yesterday = parseBody(
      await request(api.server).get(`/api/days/${YESTERDAY}`).expect(200),
      dayResponseSchema,
    );
    const today = parseBody(
      await request(api.server).get(`/api/days/${TODAY}`).expect(200),
      dayResponseSchema,
    );

    expect(yesterday.outings).toHaveLength(1);
    expect(yesterday.outings[0]).toMatchObject({
      start: "22:00",
      end: "02:30",
      endsNextDay: true,
    });
    expect(today.outings).toEqual([]);
    expect(today.logged).toBe(false);
  });

  it("reuses a known person whatever the case or the accents, with the first spelling", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Lunch", people: ["Zoé", "Romain"] }] })
      .expect(200);

    const response = await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        outings: [{ description: "Bar", people: ["zoe", " ROMAIN ", "Sarah"] }],
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).outings[0]?.people).toEqual([
      "Zoé",
      "Romain",
      "Sarah",
    ]);
    expect((await dayLogs.list()).map((person) => person.name).sort()).toEqual([
      "Romain",
      "Sarah",
      "Zoé",
    ]);
  });

  it("names a person once on an outing, even when typed twice", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Lunch", people: ["Zoé", "zoe"] }] })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).outings[0]?.people).toEqual([
      "Zoé",
    ]);
  });

  it("replaces the outings of a day and forgets a person who is on no outing any more", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        outings: [
          { description: "Lunch", people: ["Romain"] },
          { description: "Bar", people: ["Thomas"] },
        ],
      })
      .expect(200);

    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Lunch", people: ["Romain"] }] })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).outings).toHaveLength(1);
    expect((await dayLogs.list()).map((person) => person.name)).toEqual([
      "Romain",
    ]);
  });

  it("is a day without outings again once its last outing is removed", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Lunch", people: ["Romain"] }] })
      .expect(200);

    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [] })
      .expect(200);

    expect(parseBody(response, dayResponseSchema)).toMatchObject({
      outings: [],
      logged: false,
    });
    expect(dayLogs.size).toBe(0);
    expect(await dayLogs.list()).toEqual([]);
  });

  it("records the times of the alcoholic drinks and answers with them in order", async () => {
    const response = await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        drinks: [
          { type: "beer", quantity: 2 },
          { type: "water", quantity: 3 },
        ],
        drinkTimes: {
          beer: ["2026-11-11T11:30:07.000Z", "2026-11-11T10:00:00.000Z"],
        },
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).drinkTimes).toEqual({
      beer: ["2026-11-11T10:00:00.000Z", "2026-11-11T11:30:07.000Z"],
      wine: [],
      spirits: [],
    });
  });

  it("brings the previous time back when the latest drink is removed", async () => {
    await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 2 }],
        drinkTimes: {
          beer: ["2026-11-11T10:00:00.000Z", "2026-11-11T11:30:00.000Z"],
        },
      })
      .expect(200);

    const response = await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 1 }],
        drinkTimes: { beer: ["2026-11-11T10:00:00.000Z"] },
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).drinkTimes.beer).toEqual([
      "2026-11-11T10:00:00.000Z",
    ]);
  });

  it("caps a time ahead of its clock at its clock", async () => {
    const response = await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 1 }],
        drinkTimes: { beer: ["2026-11-11T12:00:20.000Z"] },
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).drinkTimes.beer).toEqual([
      NOON_ON_THE_ELEVENTH.toISOString(),
    ]);
  });

  it("keeps a drink of half past one at night on the log of the day before", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 1 }],
        drinkTimes: { beer: ["2026-11-11T00:30:00.000Z"] },
      })
      .expect(200);

    expect(parseBody(response, dayResponseSchema).drinkTimes.beer).toEqual([
      "2026-11-11T00:30:00.000Z",
    ]);
  });

  it("records no time for a stamp outside the window of the log that is edited", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 2 }],
        drinkTimes: {
          beer: ["2026-11-10T18:00:00.000Z", "2026-11-11T11:00:00.000Z"],
        },
      })
      .expect(200);

    const body = parseBody(response, dayResponseSchema);
    expect(body.drinkTimes.beer).toEqual(["2026-11-10T18:00:00.000Z"]);
    expect(body.totals.alcoholicDrinks).toBe(2);
  });

  it("refuses more times than drinks of a type, naming the type", async () => {
    const response = await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 1 }],
        drinkTimes: {
          beer: ["2026-11-11T10:00:00.000Z", "2026-11-11T11:00:00.000Z"],
        },
      })
      .expect(400);

    expect(pathsOf(response)).toEqual(["drinkTimes.beer"]);
  });

  it("refuses a time that is not an instant, naming its position", async () => {
    const response = await request(api.server)
      .put(`/api/days/${TODAY}`)
      .send({
        drinks: [{ type: "beer", quantity: 1 }],
        drinkTimes: { beer: ["16:28"] },
      })
      .expect(400);

    expect(pathsOf(response)).toEqual(["drinkTimes.beer.0"]);
  });

  it("reports one message per field that is wrong", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ weightKg: 500, mood: 9, memo: "x".repeat(2001) })
      .expect(400);

    expect(pathsOf(response)).toEqual(["weightKg", "mood", "memo"]);
  });

  it("refuses a size that the drink type does not allow, naming the serving", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        drinks: [
          { type: "beer", quantity: 1 },
          { type: "wine", sizeMl: 250, quantity: 1 },
        ],
      })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "drinks.1.sizeMl", message: "Invalid input: expected 125" },
    ]);
  });

  it("refuses an end time without a start time", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Concert", end: "02:30" }] })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "outings.0.start", message: "an end time needs a start time" },
    ]);
  });

  it("refuses an end equal to the start, naming the outing", async () => {
    const response = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        outings: [
          { description: "Lunch" },
          { description: "Concert", start: "22:00", end: "22:00" },
        ],
      })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "outings.1.end", message: "must differ from the start" },
    ]);
  });

  it("refuses an outing without a description, or with a blank one", async () => {
    const missing = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ start: "20:00" }] })
      .expect(400);
    const blank = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "   " }] })
      .expect(400);

    expect(pathsOf(missing)).toEqual(["outings.0.description"]);
    expect(pathsOf(blank)).toEqual(["outings.0.description"]);
  });

  it("refuses a blank name, more than twelve people and more than twenty outings", async () => {
    const blankName = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Bar", people: ["Romain", "  "] }] })
      .expect(400);
    const crowd = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        outings: [
          {
            description: "Bar",
            people: Array.from(
              { length: 13 },
              (_, index) => `Person ${String(index)}`,
            ),
          },
        ],
      })
      .expect(400);
    const tooMany = await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        outings: Array.from({ length: 21 }, () => ({ description: "Bar" })),
      })
      .expect(400);

    expect(pathsOf(blankName)).toEqual(["outings.0.people.1"]);
    expect(pathsOf(crowd)).toEqual(["outings.0.people"]);
    expect(pathsOf(tooMany)).toEqual(["outings"]);
  });

  it("refuses the evening of the earlier model", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ eveningOut: { out: false } })
      .expect(400);
  });

  it("refuses a date in the future", async () => {
    const response = await request(api.server)
      .put(`/api/days/${TOMORROW}`)
      .send({ weightKg: 80 })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "date", message: "must not be in the future" },
    ]);
  });
});

describe("DELETE /api/days/:date", () => {
  it("clears the day and answers without a body", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ weightKg: 80 })
      .expect(200);

    const response = await request(api.server)
      .delete(`/api/days/${YESTERDAY}`)
      .expect(204);

    expect(bodyOf(response)).toEqual({});
    expect(dayLogs.size).toBe(0);
  });

  it("stays quiet about a day that holds nothing", async () => {
    await request(api.server).delete(`/api/days/${YESTERDAY}`).expect(204);
    await request(api.server).delete(`/api/days/${YESTERDAY}`).expect(204);
  });

  it("refuses a date in the future", async () => {
    await request(api.server).delete(`/api/days/${TOMORROW}`).expect(400);
  });
});

describe("GET /api/days", () => {
  it("answers with one summary per date of the range, empty days included", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({
        weightKg: 82.45,
        drinks: [
          { type: "coffee", quantity: 2 },
          { type: "water", quantity: 4 },
          { type: "soda", sizeMl: 250, quantity: 2 },
          { type: "beer", quantity: 2 },
          { type: "wine", quantity: 1 },
        ],
        outings: [
          { description: "Lunch", people: ["Sarah"] },
          { description: "Concert", start: "22:00", end: "02:30" },
        ],
        mood: 4,
        energy: 2,
        memo: "Loud and good.",
      })
      .expect(200);

    const body = parseBody(
      await request(api.server)
        .get(`/api/days?from=${YESTERDAY}&to=${TODAY}`)
        .expect(200),
      dayRangeResponseSchema,
    );

    expect(body.days).toHaveLength(2);
    expect(body.days[0]).toMatchObject({
      date: YESTERDAY,
      logged: true,
      weightKg: 82.45,
      mood: 4,
      energy: 2,
      outings: [
        {
          description: "Lunch",
          start: null,
          end: null,
          endsNextDay: false,
          people: ["Sarah"],
        },
        {
          description: "Concert",
          start: "22:00",
          end: "02:30",
          endsNextDay: true,
          people: [],
        },
      ],
      alcoholicDrinks: 3,
      coffeeCups: 2,
      waterMl: 1000,
      sodaMl: 500,
      alcoholicKcal: 515,
      sugaryKcal: 212,
      hasMemo: true,
    });
    expect(body.days[1]).toMatchObject({
      date: TODAY,
      logged: false,
      weightKg: null,
      outings: [],
      alcoholicDrinks: 0,
      alcoholUnits: 0,
      sodaMl: 0,
      alcoholicKcal: 0,
      sugaryKcal: 0,
      hasMemo: false,
    });
  });

  it("counts a day that only holds an outing as logged", async () => {
    await request(api.server)
      .put(`/api/days/${YESTERDAY}`)
      .send({ outings: [{ description: "Coffee with Clara" }] })
      .expect(200);

    const body = parseBody(
      await request(api.server)
        .get(`/api/days?from=${YESTERDAY}&to=${YESTERDAY}`)
        .expect(200),
      dayRangeResponseSchema,
    );

    expect(body.days[0]).toMatchObject({
      outings: [{ description: "Coffee with Clara" }],
      logged: true,
    });
  });

  it("answers with a single day when both bounds are the same date", async () => {
    const body = parseBody(
      await request(api.server)
        .get(`/api/days?from=${TODAY}&to=${TODAY}`)
        .expect(200),
      dayRangeResponseSchema,
    );

    expect(body.days).toHaveLength(1);
  });

  it("requires both bounds", async () => {
    await request(api.server).get(`/api/days?from=${YESTERDAY}`).expect(400);
    await request(api.server).get("/api/days").expect(400);
  });

  it("refuses a range that runs backwards", async () => {
    const response = await request(api.server)
      .get(`/api/days?from=${TODAY}&to=${YESTERDAY}`)
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "must not be before from" },
    ]);
  });

  it("accepts 366 days and refuses 367", async () => {
    await request(api.server)
      .get(`/api/days?from=2025-11-11&to=${TODAY}`)
      .expect(200);

    const response = await request(api.server)
      .get(`/api/days?from=2025-11-10&to=${TODAY}`)
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "the range must cover at most 366 days" },
    ]);
  });

  it("refuses a bound in the future", async () => {
    const response = await request(api.server)
      .get(`/api/days?from=${TODAY}&to=${TOMORROW}`)
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "must not be in the future" },
    ]);
  });
});

describe("GET /api/days/default", () => {
  it("answers with today after 05:00 local time", async () => {
    const response = await request(api.server)
      .get("/api/days/default")
      .expect(200);

    expect(parseBody(response, defaultDayResponseSchema)).toEqual({
      date: TODAY,
    });
  });

  it("answers with the previous date before 05:00 local time", async () => {
    clock.moveTo(new Date("2026-11-11T03:59:00Z"));

    const response = await request(api.server)
      .get("/api/days/default")
      .expect(200);

    expect(parseBody(response, defaultDayResponseSchema)).toEqual({
      date: YESTERDAY,
    });
  });

  it("is not taken for a date", async () => {
    await request(api.server).get("/api/days/default").expect(200);
    await request(api.server).get("/api/days/defaults").expect(400);
  });
});

describe("GET /api/streak", () => {
  it("answers with two zeros while nothing is logged", async () => {
    const response = await request(api.server).get("/api/streak").expect(200);

    expect(parseBody(response, streakResponseSchema)).toEqual({
      current: 0,
      longest: 0,
    });
  });

  it("counts the days up to today and the longest run of the history", async () => {
    for (const date of ["2026-11-01", "2026-11-02", YESTERDAY, TODAY]) {
      await request(api.server)
        .put(`/api/days/${date}`)
        .send({ mood: 3 })
        .expect(200);
    }

    const response = await request(api.server).get("/api/streak").expect(200);

    expect(parseBody(response, streakResponseSchema)).toEqual({
      current: 2,
      longest: 2,
    });
  });

  it("counts up to yesterday when today holds nothing", async () => {
    for (const date of ["2026-11-09", YESTERDAY]) {
      await request(api.server)
        .put(`/api/days/${date}`)
        .send({ mood: 3 })
        .expect(200);
    }

    const response = await request(api.server).get("/api/streak").expect(200);

    expect(parseBody(response, streakResponseSchema)).toEqual({
      current: 2,
      longest: 2,
    });
  });
});
