import {
  type RoadDayResponse,
  apiErrorResponseSchema,
  roadDayResponseSchema,
} from "@lifeos/contracts";
import request, { type Response } from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import {
  DAWARICH_TEST_KEY,
  DAWARICH_TEST_URL,
  emptyReply,
  fixtureSecrets,
  serveDawarich,
} from "../../../test/dawarich-server.js";
import { FakeCatalogServer } from "../../../test/fake-catalog-server.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import type { RoadAccess } from "../../application/road/road-source.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import type { RoadConfiguration } from "../configuration/road-configuration.js";
import { createRoadAccess, roadNoticeOf } from "./road-access.js";

const NOON_ON_SATURDAY = new Date("2026-12-12T12:00:00Z");

const DAWARICH: RoadConfiguration = {
  source: "dawarich",
  dawarichUrl: DAWARICH_TEST_URL,
  dawarichApiKey: DAWARICH_TEST_KEY,
};

let api: TestApi | null = null;

afterEach(async () => {
  await api?.app.close();
  api = null;
});

function accessFor(
  configuration: RoadConfiguration,
  clock: FixedClock,
  server: FakeCatalogServer = serveDawarich(),
  warnings: string[] = [],
): RoadAccess {
  return createRoadAccess({
    configuration,
    clock,
    log: { warn: (message) => warnings.push(message) },
    notice: () => undefined,
    fetch: server.fetch,
  });
}

async function roadDay(
  date: string,
  access: (clock: FixedClock) => RoadAccess,
): Promise<Response> {
  const clock = new FixedClock(NOON_ON_SATURDAY);
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(EMPTY_GOALS),
    clock,
    roadAccess: access(clock),
  });
  return request(api.server).get(`/api/road/day/${date}`);
}

function answerOf(response: Response): RoadDayResponse {
  return parseBody(response, roadDayResponseSchema);
}

describe("GET /api/road/day/:date", () => {
  it("answers a ready day read from Dawarich", async () => {
    const response = await roadDay("2026-12-11", (clock) =>
      accessFor(DAWARICH, clock),
    );

    expect(response.status).toBe(200);
    const answer = answerOf(response);
    expect(answer).toMatchObject({
      state: "ready",
      date: "2026-12-11",
      source: "dawarich",
      day: { distanceMeters: 49_450, durationSeconds: 4_560, drives: 3 },
      month: { month: "2026-12", distanceMeters: 82_450 },
      year: { year: 2026, distanceMeters: 9_355_450 },
    });
    expect(answer.state === "ready" && answer.stops[0]).toEqual({
      name: "Harbourline Depot",
      named: true,
      arrivedAt: "2026-12-11T07:05:00.000Z",
      leftAt: "2026-12-11T12:05:00.000Z",
      latitude: -43.55301,
      longitude: 172.68342,
    });
    expect(answer.state === "ready" && answer.track.lines[1]?.at(-1)).toEqual([
      -43.55603, 172.67702,
    ]);
    expect(response.text).not.toContain(DAWARICH_TEST_KEY);
    expect(response.text).not.toContain("dawarich.test");
  });

  it("answers a ready day from the demo source", async () => {
    const response = await roadDay("2026-12-09", (clock) =>
      accessFor(
        { source: "demo", dawarichUrl: null, dawarichApiKey: null },
        clock,
        new FakeCatalogServer(),
      ),
    );

    const answer = answerOf(response);
    expect(answer).toMatchObject({ state: "ready", source: "demo" });
    expect(answer.state === "ready" && answer.week.days).toHaveLength(7);
  });

  it("answers an empty day with the week, the month and the year", async () => {
    const server = serveDawarich(new FakeCatalogServer(), {
      points: { status: 200, body: "[]", contentType: "application/json" },
    });

    const answer = answerOf(
      await roadDay("2026-12-12", (clock) =>
        accessFor(DAWARICH, clock, server),
      ),
    );

    expect(answer).toMatchObject({
      state: "empty",
      date: "2026-12-12",
      source: "dawarich",
      week: { isoWeek: "2026-W50" },
      month: { month: "2026-12", distanceMeters: 82_450 },
      year: { year: 2026 },
    });
  });

  it("answers not_configured without the settings, and asks nothing", async () => {
    const server = serveDawarich();

    const response = await roadDay("2026-12-11", (clock) =>
      accessFor(
        {
          source: "dawarich",
          dawarichUrl: DAWARICH_TEST_URL,
          dawarichApiKey: null,
        },
        clock,
        server,
      ),
    );

    expect(answerOf(response)).toEqual({
      state: "not_configured",
      date: "2026-12-11",
    });
    expect(server.requests).toEqual([]);
  });

  it("answers unavailable with the reason only, and writes nothing private", async () => {
    const warnings: string[] = [];
    const server = serveDawarich(new FakeCatalogServer(), {
      visits: emptyReply(401),
    });

    const response = await roadDay("2026-12-11", (clock) =>
      accessFor(DAWARICH, clock, server, warnings),
    );

    expect(response.status).toBe(200);
    expect(answerOf(response)).toEqual({
      state: "unavailable",
      date: "2026-12-11",
      reason: "key_refused",
    });
    expect(warnings).toEqual(["Dawarich visits: answered 401"]);
    for (const secret of fixtureSecrets()) {
      expect(response.text).not.toContain(secret);
    }
  });

  it.each(["2026-12-13", "2026-13-01", "today"])(
    "refuses the day %s",
    async (date) => {
      const response = await roadDay(date, (clock) =>
        accessFor(DAWARICH, clock),
      );

      expect(response.status).toBe(400);
      expect(parseBody(response, apiErrorResponseSchema).error.code).toBe(
        "validation_failed",
      );
    },
  );
});

describe("the line written at start", () => {
  it("names the missing settings, never their values", () => {
    expect(
      roadNoticeOf({
        source: "dawarich",
        dawarichUrl: null,
        dawarichApiKey: null,
      }),
    ).toBe(
      "DAWARICH_URL and DAWARICH_API_KEY are not set: road data is not shown",
    );
    expect(
      roadNoticeOf({
        source: "dawarich",
        dawarichUrl: DAWARICH_TEST_URL,
        dawarichApiKey: null,
      }),
    ).toBe("DAWARICH_API_KEY is not set: road data is not shown");
    expect(
      roadNoticeOf({
        source: "dawarich",
        dawarichUrl: null,
        dawarichApiKey: DAWARICH_TEST_KEY,
      }),
    ).toBe("DAWARICH_URL is not set: road data is not shown");
  });

  it("says when the demo source is used, and nothing when Dawarich is set", () => {
    expect(
      roadNoticeOf({ source: "demo", dawarichUrl: null, dawarichApiKey: null }),
    ).toBe(
      "ROAD_DATA_SOURCE is demo: road data comes from the fictional demo source",
    );
    expect(roadNoticeOf(DAWARICH)).toBeNull();
  });

  it("is written once when the access is created", () => {
    const notices: string[] = [];

    createRoadAccess({
      configuration: {
        source: "dawarich",
        dawarichUrl: null,
        dawarichApiKey: null,
      },
      clock: new FixedClock(NOON_ON_SATURDAY),
      log: { warn: () => undefined },
      notice: (message) => notices.push(message),
    });

    expect(notices).toHaveLength(1);
  });
});
