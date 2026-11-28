import { alcoholFreeStretchResponseSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const FRIDAY_EVENING = new Date("2026-11-13T20:40:08.000Z");
const FRIDAY = "2026-11-13";

let clock: FixedClock;
let api: TestApi;

beforeEach(async () => {
  clock = new FixedClock(FRIDAY_EVENING);
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
  });
});

afterEach(async () => {
  await api.app.close();
});

async function logDay(date: string, day: object): Promise<void> {
  await request(api.server).put(`/api/days/${date}`).send(day).expect(200);
}

async function stretch() {
  return parseBody(
    await request(api.server)
      .get("/api/alcohol-free-stretch")
      .expect(200)
      .expect("Content-Type", /json/),
    alcoholFreeStretchResponseSchema,
  );
}

describe("GET /api/alcohol-free-stretch", () => {
  it("has no data while no alcoholic drink is logged", async () => {
    await logDay(FRIDAY, { drinks: [{ type: "water", quantity: 4 }] });

    expect(await stretch()).toEqual({ state: "no_data" });
  });

  it("starts the stretch at the recorded time of the latest drink", async () => {
    await logDay(FRIDAY, {
      drinks: [{ type: "beer", quantity: 2 }],
      drinkTimes: {
        beer: ["2026-11-13T14:10:00.000Z", "2026-11-13T15:28:00.000Z"],
      },
    });

    expect(await stretch()).toEqual({
      state: "counting",
      currentStretchStart: "2026-11-13T15:28:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: FRIDAY,
      longestStretch: { start: "2026-11-13T15:28:00.000Z", end: null },
    });
  });

  it("goes back to the previous drink when the latest one is removed", async () => {
    await logDay(FRIDAY, {
      drinks: [{ type: "beer", quantity: 2 }],
      drinkTimes: {
        beer: ["2026-11-13T14:10:00.000Z", "2026-11-13T15:28:00.000Z"],
      },
    });
    await logDay(FRIDAY, {
      drinks: [{ type: "beer", quantity: 1 }],
      drinkTimes: { beer: ["2026-11-13T14:10:00.000Z"] },
    });

    expect(await stretch()).toEqual({
      state: "counting",
      currentStretchStart: "2026-11-13T14:10:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: FRIDAY,
      longestStretch: { start: "2026-11-13T14:10:00.000Z", end: null },
    });
  });

  it("has no data again when the only alcoholic drink is removed", async () => {
    await logDay(FRIDAY, { drinks: [{ type: "beer", quantity: 1 }] });
    await logDay(FRIDAY, { drinks: [] });

    expect(await stretch()).toEqual({ state: "no_data" });
  });

  it("places a past drink without a time at the end of its day", async () => {
    await logDay("2026-11-07", { drinks: [{ type: "beer", quantity: 3 }] });

    expect(await stretch()).toMatchObject({
      currentStretchStart: "2026-11-07T23:00:00.000Z",
    });
  });

  it("places it at the latest end among the outings of the day, after midnight included", async () => {
    await logDay("2026-11-06", {
      drinks: [{ type: "wine", quantity: 2 }],
      outings: [
        { description: "Dinner", start: "19:30", end: "23:45" },
        { description: "Shopping", start: "13:00", end: "16:00" },
        { description: "Coffee" },
      ],
    });
    await logDay("2026-11-07", {
      drinks: [{ type: "beer", quantity: 3 }],
      outings: [
        { description: "Lunch", start: "12:00", end: "14:00" },
        { description: "Concert", start: "21:00", end: "01:30" },
      ],
    });

    expect(await stretch()).toEqual({
      state: "counting",
      currentStretchStart: "2026-11-08T00:30:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: "2026-11-07",
      longestStretch: { start: "2026-11-08T00:30:00.000Z", end: null },
    });
    clock.moveTo(new Date("2026-11-08T12:00:00.000Z"));
    expect(await stretch()).toMatchObject({
      longestStretch: {
        start: "2026-11-06T22:45:00.000Z",
        end: "2026-11-08T00:30:00.000Z",
      },
    });
  });

  it("gives the longest gap between drinks while the current stretch is shorter", async () => {
    await logDay("2026-10-06", { drinks: [{ type: "beer", quantity: 1 }] });
    await logDay("2026-10-24", {
      drinks: [{ type: "beer", quantity: 2 }],
      drinkTimes: { beer: ["2026-10-24T18:00:00.000Z"] },
    });
    await logDay("2026-11-07", { drinks: [{ type: "spirits", quantity: 1 }] });

    expect(await stretch()).toEqual({
      state: "counting",
      currentStretchStart: "2026-11-07T23:00:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: "2026-11-07",
      longestStretch: {
        start: "2026-10-06T22:00:00.000Z",
        end: "2026-10-24T18:00:00.000Z",
      },
    });
  });

  it("names the log day of the latest drink, the day before for a drink after midnight", async () => {
    await logDay("2026-11-11", {
      drinks: [{ type: "wine", quantity: 1 }],
      drinkTimes: { wine: ["2026-11-11T19:00:00.000Z"] },
    });
    await logDay("2026-11-12", {
      drinks: [{ type: "beer", quantity: 1 }],
      drinkTimes: { beer: ["2026-11-13T01:30:00.000Z"] },
    });

    expect(await stretch()).toMatchObject({
      currentStretchStart: "2026-11-13T01:30:00.000Z",
      lastDrinkDay: "2026-11-12",
    });
  });

  it("places a drink without a time at the end of an outing that starts after midnight, on the next calendar date", async () => {
    await logDay("2026-11-07", {
      drinks: [{ type: "beer", quantity: 2 }],
      outings: [
        { description: "Dinner", start: "19:30", end: "23:45" },
        { description: "Club", start: "01:00", end: "03:30" },
      ],
    });

    expect(await stretch()).toMatchObject({
      currentStretchStart: "2026-11-08T02:30:00.000Z",
      lastDrinkDay: "2026-11-07",
    });
  });

  it("never starts in the future for a drink of today without a time", async () => {
    await logDay(FRIDAY, { drinks: [{ type: "beer", quantity: 1 }] });

    expect(await stretch()).toMatchObject({
      currentStretchStart: FRIDAY_EVENING.toISOString(),
    });
  });
});
