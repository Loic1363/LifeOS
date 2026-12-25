import {
  apiErrorResponseSchema,
  socialResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const FRIDAY_EVENING = new Date("2026-12-25T18:00:00Z");

interface LoggedOuting {
  readonly description: string;
  readonly start?: string;
  readonly end?: string;
  readonly people?: readonly string[];
}

let api: TestApi;
let other: TestApi;

beforeEach(async () => {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(FRIDAY_EVENING),
  });
  other = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(FRIDAY_EVENING),
  });
});

afterEach(async () => {
  await api.app.close();
  await other.app.close();
});

async function logOutings(
  target: TestApi,
  date: string,
  ...outings: readonly LoggedOuting[]
): Promise<void> {
  await request(target.server)
    .put(`/api/days/${date}`)
    .send({ outings })
    .expect(200);
}

async function social(target: TestApi = api, query = "") {
  return parseBody(
    await request(target.server)
      .get(`/api/social${query}`)
      .expect(200)
      .expect("Content-Type", /json/),
    socialResponseSchema,
  );
}

describe("GET /api/social", () => {
  it("answers for today with nothing while nothing is logged", async () => {
    const answer = await social();

    expect(answer.date).toBe("2026-12-25");
    expect(answer.weeklyGoal).toBe(2);
    expect(answer.outings.thisWeek).toBe(0);
    expect(answer.outings.weeks).toEqual([
      { week: "2026-W52", monday: "2026-12-21", count: 0, current: true },
    ]);
    expect(answer.people.seen).toEqual([]);
    expect(answer.evenings.averageHome).toBeNull();
    expect(answer.evenings.sleepAfter.enough).toBe(false);
    expect(answer.score.points).toBe(0);
  });

  it("figures out the outings, the people and the evenings that were logged", async () => {
    await logOutings(
      api,
      "2026-12-19",
      {
        description: "Bar",
        start: "21:00",
        end: "01:30",
        people: ["Romain", "Sarah"],
      },
      { description: "Late show", start: "02:00", end: "03:00" },
    );
    await logOutings(api, "2026-12-24", {
      description: "Christmas Eve",
      start: "19:00",
      people: ["sarah"],
    });

    const answer = await social();
    const ids = new Map(
      answer.people.seen.map(({ person }) => [person.name, person.id]),
    );

    expect(answer.outings.thisWeek).toBe(1);
    expect(answer.outings.matrix.days).toEqual([
      { date: "2026-12-19", count: 2, descriptions: ["Bar", "Late show"] },
      { date: "2026-12-24", count: 1, descriptions: ["Christmas Eve"] },
    ]);
    expect(answer.outings.latest[0]).toEqual({
      date: "2026-12-24",
      description: "Christmas Eve",
      start: 1140,
      end: null,
      people: [{ id: ids.get("Sarah"), name: "Sarah" }],
    });
    expect(
      answer.people.seen.map(({ person, outings }) => [person.name, outings]),
    ).toEqual([
      ["Sarah", 2],
      ["Romain", 1],
    ]);
    expect(answer.people.newCount).toBe(2);
    expect(answer.evenings.withoutEnd).toBe(1);
    expect(answer.evenings.latestReturn).toEqual({
      date: "2026-12-19",
      minute: 1620,
    });
    expect(answer.evenings.ranges.outings).toEqual([
      { date: "2026-12-19", description: "Late show", start: 1560, end: 1620 },
      { date: "2026-12-19", description: "Bar", start: 1260, end: 1530 },
    ]);
  });

  it("never shows the outings of another data set", async () => {
    await logOutings(api, "2026-12-24", {
      description: "Dinner",
      people: ["Romain"],
    });

    const empty = await social(other);

    expect(empty.people.seen).toEqual([]);
    expect(empty.outings.latest).toEqual([]);
    expect(empty.outings.matrix.days).toEqual([]);
    expect((await social(api)).people.seen).toHaveLength(1);
  });

  it("answers for a given date in the past", async () => {
    await logOutings(api, "2026-12-24", { description: "Dinner" });

    const answer = await social(api, "?date=2026-12-20");

    expect(answer.date).toBe("2026-12-20");
    expect(answer.outings.latest).toEqual([]);
  });

  it("refuses a date in the future, a malformed date and an unknown parameter", async () => {
    for (const query of ["?date=2026-12-27", "?date=26-12-2026", "?weeks=4"]) {
      const response = await request(api.server)
        .get(`/api/social${query}`)
        .expect(400);
      expect(apiErrorResponseSchema.safeParse(response.body).success).toBe(
        true,
      );
    }
  });
});
