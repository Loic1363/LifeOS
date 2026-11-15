import {
  apiErrorResponseSchema,
  peopleResponseSchema,
  peopleSeenResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const NOON_ON_THE_FIFTEENTH = new Date("2026-11-15T12:00:00Z");
const THREE_AT_NIGHT_ON_THE_FIFTEENTH = new Date("2026-11-15T02:00:00Z");

let clock: FixedClock;
let api: TestApi;

beforeEach(async () => {
  clock = new FixedClock(NOON_ON_THE_FIFTEENTH);
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
  });
});

afterEach(async () => {
  await api.app.close();
});

async function logOutings(
  date: string,
  ...outings: readonly (readonly string[])[]
): Promise<void> {
  await request(api.server)
    .put(`/api/days/${date}`)
    .send({
      outings: outings.map((people, index) => ({
        description: `Outing ${String(index + 1)}`,
        people,
      })),
    })
    .expect(200);
}

async function people() {
  return parseBody(
    await request(api.server)
      .get("/api/people")
      .expect(200)
      .expect("Content-Type", /json/),
    peopleResponseSchema,
  ).people;
}

async function seen(query = "") {
  return parseBody(
    await request(api.server)
      .get(`/api/people/seen${query}`)
      .expect(200)
      .expect("Content-Type", /json/),
    peopleSeenResponseSchema,
  );
}

describe("GET /api/people", () => {
  it("answers with nobody while no outing names anyone", async () => {
    await logOutings("2026-11-14", []);

    expect(await people()).toEqual([]);
  });

  it("lists every known name once, in name order whatever the case or the accents", async () => {
    await logOutings("2026-11-10", ["Zoé", "romain"]);
    await logOutings("2026-11-14", ["ROMAIN", "Élodie"], ["zoe", "Anne"]);

    expect((await people()).map((person) => person.name)).toEqual([
      "Anne",
      "Élodie",
      "romain",
      "Zoé",
    ]);
  });

  it("gives each person an identifier", async () => {
    await logOutings("2026-11-14", ["Romain", "Sarah"]);

    const listed = await people();

    expect(new Set(listed.map((person) => person.id)).size).toBe(2);
    expect(listed.every((person) => person.id >= 1)).toBe(true);
  });

  it("forgets a person who is on no outing any more", async () => {
    await logOutings("2026-11-13", ["Romain"]);
    await logOutings("2026-11-14", ["Thomas"]);

    await logOutings("2026-11-14", []);
    expect((await people()).map((person) => person.name)).toEqual(["Romain"]);

    await request(api.server).delete("/api/days/2026-11-13").expect(204);
    expect(await people()).toEqual([]);
  });
});

describe("GET /api/people/seen", () => {
  it("answers with nobody over the thirty days ending today while nothing is logged", async () => {
    expect(await seen()).toEqual({
      from: "2026-10-17",
      to: "2026-11-15",
      people: [],
    });
  });

  it("counts the outings of each person over the last thirty days, most seen first", async () => {
    await logOutings("2026-10-20", ["Romain", "Thomas"]);
    await logOutings("2026-11-07", ["Romain"], ["Sarah", "Romain"]);
    await logOutings("2026-11-15", ["sarah"], []);

    expect((await seen()).people).toEqual([
      { name: "Romain", outings: 3 },
      { name: "Sarah", outings: 2 },
      { name: "Thomas", outings: 1 },
    ]);
  });

  it("leaves out the outings before the thirty days, the first day included", async () => {
    await logOutings("2026-10-16", ["Thomas"]);
    await logOutings("2026-10-17", ["Romain"]);

    expect((await seen()).people).toEqual([{ name: "Romain", outings: 1 }]);
  });

  it("answers for the thirty days ending on a given date", async () => {
    await logOutings("2026-10-16", ["Thomas"]);
    await logOutings("2026-11-10", ["Romain"]);

    expect(await seen("?date=2026-10-31")).toEqual({
      from: "2026-10-02",
      to: "2026-10-31",
      people: [{ name: "Thomas", outings: 1 }],
    });
  });

  it("defaults to the log day: the previous day before five in the morning", async () => {
    clock.moveTo(THREE_AT_NIGHT_ON_THE_FIFTEENTH);

    expect(await seen()).toMatchObject({
      from: "2026-10-16",
      to: "2026-11-14",
    });
  });

  it("refuses a future date, a malformed date and an unknown parameter", async () => {
    for (const query of ["?date=2026-11-16", "?date=15-11-2026", "?days=30"]) {
      const response = await request(api.server)
        .get(`/api/people/seen${query}`)
        .expect(400);

      expect(
        parseBody(response, apiErrorResponseSchema).error.issues.length,
      ).toBeGreaterThan(0);
    }
  });
});
