import { describe, expect, it } from "vitest";
import {
  ACTIVITY_DETAIL_PREFIX,
  ACTIVITY_SEARCH_PREFIX,
  DAILY_SUMMARIES_PREFIX,
  FAKE_API_KEY,
  FAKE_BASE_URL,
  FakeGarmin,
  SLEEP_PREFIX,
  TOKEN_PATH_PREFIX,
  fakeJwt,
  garminFixture,
  json,
  queryOf,
  status,
} from "../../../test/fake-garmin.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  type GarminSource,
  GarminSourceError,
  UNCONFIGURED_GARMIN_SOURCE,
} from "../../application/garmin/garmin-source.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { DateRange } from "../../domain/garmin/sync-range.js";
import { createGarminSource } from "./create-garmin-source.js";
import { tokenExpiry } from "./garmin-token-source.js";

const NOW = new Date("2026-11-13T10:00:00Z");
const WHOLE_HISTORY: DateRange = {
  from: unsafeCalendarDate(2026, 4, 16),
  to: unsafeCalendarDate(2026, 11, 13),
};
const LAST_DAYS: DateRange = {
  from: unsafeCalendarDate(2026, 11, 9),
  to: unsafeCalendarDate(2026, 11, 13),
};

interface Harness {
  readonly garmin: FakeGarmin;
  readonly source: GarminSource;
  readonly clock: FixedClock;
  readonly pauses: number[];
}

function harness(garmin = new FakeGarmin()): Harness {
  const clock = new FixedClock(NOW);
  const pauses: number[] = [];
  const source = createGarminSource(
    {
      apiKey: FAKE_API_KEY,
      baseUrl: FAKE_BASE_URL,
      fetch: garmin.fetch,
      pause: (milliseconds) => {
        pauses.push(milliseconds);
        return Promise.resolve();
      },
    },
    clock,
  );
  return { garmin, source, clock, pauses };
}

async function collect<Item>(
  batches: AsyncIterable<readonly Item[]>,
): Promise<Item[][]> {
  const collected: Item[][] = [];
  for await (const batch of batches) {
    collected.push([...batch]);
  }
  return collected;
}

async function failureOf(work: Promise<unknown>): Promise<GarminSourceError> {
  try {
    await work;
  } catch (error) {
    if (error instanceof GarminSourceError) {
      return error;
    }
    throw error;
  }
  throw new Error("The work did not fail");
}

describe("createGarminSource", () => {
  it("is not configured without a key and refuses every fetch", async () => {
    const source = createGarminSource(
      { apiKey: null, baseUrl: FAKE_BASE_URL },
      new FixedClock(NOW),
    );

    expect(source).toBe(UNCONFIGURED_GARMIN_SOURCE);
    expect(source.isConfigured()).toBe(false);
    const failure = await failureOf(collect(source.sleeps(LAST_DAYS)));
    expect(failure.code).toBe("not_configured");
  });
});

describe("GarminPersonalApiClient", () => {
  it("asks for a token with the key, then reads data with the token", async () => {
    const { garmin, source } = harness(
      new FakeGarmin().onGet(
        DAILY_SUMMARIES_PREFIX,
        json(garminFixture("daily-summaries")),
      ),
    );

    const [batch] = await collect(source.dailySummaries(LAST_DAYS));

    expect(batch).toHaveLength(3);
    expect(garmin.requests.map((request) => request.method)).toEqual([
      "POST",
      "GET",
    ]);
    expect(garmin.requests[0]?.authorization).toBe(`ApiKey ${FAKE_API_KEY}`);
    expect(garmin.requests[1]?.authorization).toMatch(
      /^Bearer [\w-]+\.[\w-]+\.[\w-]+$/,
    );
    expect(queryOf(garmin.requests[1]).get("startDate")).toBe("2026-11-09");
    expect(queryOf(garmin.requests[1]).get("endDate")).toBe("2026-11-13");
    expect(source.requestsMade()).toBe(2);
  });

  it("reads sleep in chunks of 31 days, one request at a time with a pause", async () => {
    const { garmin, source, pauses } = harness(
      new FakeGarmin().onGet(SLEEP_PREFIX, json([])),
    );

    const batches = await collect(source.sleeps(WHOLE_HISTORY));

    const sleepRequests = garmin.requestsTo(SLEEP_PREFIX);
    expect(batches).toHaveLength(7);
    expect(
      sleepRequests.map((request) => queryOf(request).get("startDate")),
    ).toEqual([
      "2026-04-16",
      "2026-05-17",
      "2026-06-17",
      "2026-07-18",
      "2026-08-18",
      "2026-09-18",
      "2026-10-19",
    ]);
    expect(queryOf(sleepRequests[6]).get("endDate")).toBe("2026-11-13");
    expect(garmin.requestsTo(TOKEN_PATH_PREFIX)).toHaveLength(1);
    expect(pauses).toEqual(Array.from({ length: 7 }, () => 1000));
  });

  it("reads the whole history of daily summaries in one request", async () => {
    const { garmin, source } = harness(
      new FakeGarmin().onGet(DAILY_SUMMARIES_PREFIX, json({ data: [] })),
    );

    await collect(source.dailySummaries(WHOLE_HISTORY));

    expect(garmin.requestsTo(DAILY_SUMMARIES_PREFIX)).toHaveLength(1);
  });

  it("pages through activities until a short page and completes items with their detail", async () => {
    const fullPage = Array.from({ length: 100 }, (_, index) => ({
      activityId: 100 + index,
      activityType: { typeKey: "walking" },
      startTimeLocal: "2026-11-09 12:00:00",
      startTimeGMT: "2026-11-09 11:00:00",
    }));
    const { garmin, source } = harness(
      new FakeGarmin()
        .onGet(
          ACTIVITY_SEARCH_PREFIX,
          json(fullPage),
          json(garminFixture("activities-page")),
        )
        .onGet(ACTIVITY_DETAIL_PREFIX, json(garminFixture("activity-detail"))),
    );

    const batches = await collect(source.activities(LAST_DAYS));

    const searches = garmin.requestsTo(ACTIVITY_SEARCH_PREFIX);
    expect(searches.map((request) => queryOf(request).get("start"))).toEqual([
      "0",
      "100",
    ]);
    expect(queryOf(searches[0]).get("limit")).toBe("100");
    expect(queryOf(searches[0]).get("sortOrder")).toBe("asc");
    expect(
      garmin.requestsTo(ACTIVITY_DETAIL_PREFIX).map((r) => r.path),
    ).toEqual(["/activity-service/activity/900004"]);
    expect(batches[0]).toHaveLength(100);
    expect(batches[1]?.map((activity) => activity.activityId)).toEqual([
      900001, 900002, 900003, 900004,
    ]);
  });

  it("reuses a token with more than an hour left and renews it otherwise", async () => {
    const garmin = new FakeGarmin()
      .onToken(
        json(fakeJwt(new Date("2026-11-13T12:00:00Z"))),
        json(fakeJwt(new Date("2026-11-14T12:00:00Z"))),
      )
      .onGet(SLEEP_PREFIX, json([]));
    const { source, clock } = harness(garmin);

    await collect(source.sleeps(LAST_DAYS));
    await collect(source.sleeps(LAST_DAYS));
    clock.moveTo(new Date("2026-11-13T11:30:00Z"));
    await collect(source.sleeps(LAST_DAYS));
    await collect(source.sleeps(LAST_DAYS));

    expect(garmin.requestsTo(TOKEN_PATH_PREFIX)).toHaveLength(2);
    expect(garmin.requestsTo(SLEEP_PREFIX)).toHaveLength(4);
  });

  it("asks for a new token once after a 401 and then succeeds", async () => {
    const garmin = new FakeGarmin().onGet(SLEEP_PREFIX, status(401), json([]));
    const { source } = harness(garmin);

    await collect(source.sleeps(LAST_DAYS));

    expect(garmin.requests.map((request) => request.method)).toEqual([
      "POST",
      "GET",
      "POST",
      "GET",
    ]);
  });

  it("reports a rejected key on the token request and on a repeated 401", async () => {
    const rejectedKey = harness(new FakeGarmin().onToken(status(401)));
    const repeated = harness(new FakeGarmin().onGet(SLEEP_PREFIX, status(401)));

    expect(
      (await failureOf(collect(rejectedKey.source.sleeps(LAST_DAYS)))).code,
    ).toBe("key_rejected");
    expect(
      (await failureOf(collect(repeated.source.sleeps(LAST_DAYS)))).code,
    ).toBe("key_rejected");
    expect(repeated.garmin.requests).toHaveLength(4);
  });

  it.each([
    [403, "key_rejected"],
    [429, "rate_limited"],
    [500, "garmin_unavailable"],
    [503, "garmin_unavailable"],
    [400, "unexpected_response"],
    [404, "unexpected_response"],
  ])("maps HTTP %i to %s", async (code, expected) => {
    const { source } = harness(
      new FakeGarmin().onGet(SLEEP_PREFIX, status(code)),
    );

    expect((await failureOf(collect(source.sleeps(LAST_DAYS)))).code).toBe(
      expected,
    );
  });

  it("reports Garmin unavailable when the network fails", async () => {
    const clock = new FixedClock(NOW);
    const source = createGarminSource(
      {
        apiKey: FAKE_API_KEY,
        baseUrl: FAKE_BASE_URL,
        fetch: () => Promise.reject(new TypeError("fetch failed")),
        pause: () => Promise.resolve(),
      },
      clock,
    );

    const failure = await failureOf(collect(source.sleeps(LAST_DAYS)));

    expect(failure.code).toBe("garmin_unavailable");
    expect(failure.message).not.toContain(FAKE_API_KEY);
  });

  it("reports an unexpected response for a body of the wrong shape", async () => {
    const notJson = harness(
      new FakeGarmin().onGet(SLEEP_PREFIX, json("<html>")),
    );
    const notArray = harness(
      new FakeGarmin().onGet(SLEEP_PREFIX, json({ a: 1 })),
    );
    const noToken = harness(new FakeGarmin().onToken(json("not-a-token")));

    for (const { source } of [notJson, notArray, noToken]) {
      const failure = await failureOf(collect(source.sleeps(LAST_DAYS)));
      expect(failure.code).toBe("unexpected_response");
    }
  });

  it("reads an empty answer as no record", async () => {
    const { source } = harness(
      new FakeGarmin().onGet(SLEEP_PREFIX, status(204)),
    );

    expect(await collect(source.sleeps(LAST_DAYS))).toEqual([[]]);
  });

  it("never puts the key or the token in an error message", async () => {
    const token = fakeJwt(new Date("2030-01-01T00:00:00Z"));
    const { source } = harness(
      new FakeGarmin().onToken(json(token)).onGet(SLEEP_PREFIX, status(500)),
    );

    const failure = await failureOf(collect(source.sleeps(LAST_DAYS)));

    expect(failure.message).not.toContain(FAKE_API_KEY);
    expect(failure.message).not.toContain(token);
    expect(failure.message).toBe(
      "Garmin answered 500 to the sleep summaries request",
    );
  });
});

describe("tokenExpiry", () => {
  it("reads the exp claim of a JWT", () => {
    expect(tokenExpiry(fakeJwt(new Date("2026-11-14T10:00:00Z")))).toBe(
      Date.parse("2026-11-14T10:00:00Z"),
    );
    expect(tokenExpiry("a.b")).toBeNull();
    expect(tokenExpiry("a.!!!.c")).toBeNull();
  });
});
