import { describe, expect, it } from "vitest";
import {
  DAWARICH_TEST_KEY,
  DAWARICH_TEST_URL,
  blockedHostReply,
  dawarichFixture,
  emptyReply,
  serveDawarich,
} from "../../../test/dawarich-server.js";
import {
  FakeCatalogServer,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import type { RoadRead } from "../../application/road/road-source.js";
import type { InstantRange } from "../../domain/road/road-periods.js";
import {
  DAWARICH_TIMEOUT_MILLISECONDS,
  DawarichClient,
  PAGES_MAX,
  pointsUrl,
  statsUrl,
  tracksUrl,
  visitsUrl,
} from "./dawarich-client.js";

const FRIDAY: InstantRange = {
  start: new Date("2026-12-10T23:00:00Z"),
  end: new Date("2026-12-11T23:00:00Z"),
};

function setUp(server: FakeCatalogServer = serveDawarich()) {
  const client = new DawarichClient({
    fetch: server.fetch,
    baseUrl: DAWARICH_TEST_URL,
    apiKey: DAWARICH_TEST_KEY,
    timeoutMilliseconds: DAWARICH_TIMEOUT_MILLISECONDS,
  });
  return { server, client };
}

function valueOf<T>(read: RoadRead<T>): T {
  if (read.kind === "failed") {
    throw new Error(`Expected a value, got ${read.failure}`);
  }
  return read.value;
}

describe("the addresses asked of Dawarich 1.23.0", () => {
  it("ask for the tracks overlapping a range in ISO 8601, 500 a page", () => {
    expect(tracksUrl(DAWARICH_TEST_URL, FRIDAY, 1)).toBe(
      "http://dawarich.test:3000/api/v1/tracks?start_at=2026-12-10T23%3A00%3A00Z&end_at=2026-12-11T22%3A59%3A59Z&per_page=500&page=1",
    );
  });

  it("ask for the points in Unix seconds, oldest first, 10 000 a page", () => {
    expect(pointsUrl(DAWARICH_TEST_URL, FRIDAY, 2)).toBe(
      "http://dawarich.test:3000/api/v1/points?start_at=1796943600&end_at=1797029999&per_page=10000&order=asc&page=2",
    );
  });

  it("ask for the visits that started in a range, and for the statistics", () => {
    expect(visitsUrl(DAWARICH_TEST_URL, FRIDAY)).toBe(
      "http://dawarich.test:3000/api/v1/visits?start_at=2026-12-10T23%3A00%3A00Z&end_at=2026-12-11T22%3A59%3A59Z",
    );
    expect(statsUrl(DAWARICH_TEST_URL)).toBe(
      "http://dawarich.test:3000/api/v1/stats",
    );
  });

  it("send the key as a Bearer token in a header, never in an address", async () => {
    const { server, client } = setUp();

    await client.drives(FRIDAY);
    await client.positions(FRIDAY);
    await client.visits(FRIDAY);
    await client.yearStats();

    expect(server.requests).toHaveLength(4);
    for (const request of server.requests) {
      expect(request.method).toBe("GET");
      expect(request.authorization).toBe(`Bearer ${DAWARICH_TEST_KEY}`);
      expect(request.url).not.toContain(DAWARICH_TEST_KEY);
      expect(request.url).not.toContain("api_key");
    }
  });
});

describe("the answers of Dawarich 1.23.0", () => {
  it("read every track with Dawarich's distance and duration", async () => {
    const drives = valueOf(await setUp().client.drives(FRIDAY));

    expect(drives).toHaveLength(4);
    expect(drives[0]).toEqual({
      startedAt: new Date("2026-12-11T16:10:00Z"),
      endedAt: new Date("2026-12-11T16:41:00Z"),
      distanceMeters: 19_030,
      durationSeconds: 1_860,
    });
  });

  it("take the duration from the times when a track has none, and skip a track it cannot read", async () => {
    const server = serveDawarich(new FakeCatalogServer(), {
      tracks: jsonReply({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {
              start_at: "2026-12-11T06:40:00Z",
              end_at: "2026-12-11T07:05:00Z",
              distance: 18_420,
              duration: null,
            },
          },
          { type: "Feature", properties: { start_at: "soon", distance: 3 } },
        ],
      }),
    });

    expect(valueOf(await setUp(server).client.drives(FRIDAY))).toEqual([
      {
        startedAt: new Date("2026-12-11T06:40:00Z"),
        endedAt: new Date("2026-12-11T07:05:00Z"),
        distanceMeters: 18_420,
        durationSeconds: 1_500,
      },
    ]);
  });

  it("read the points with their coordinates, track, city and country, skipping a point without coordinates", async () => {
    const positions = valueOf(await setUp().client.positions(FRIDAY));

    expect(positions).toHaveLength(12);
    expect(positions[0]).toEqual({
      at: new Date("2026-12-10T23:01:00Z"),
      latitude: -43.59512,
      longitude: 172.43012,
      trackId: 811,
      city: "Rolleston",
      country: "New Zealand",
    });
    expect(positions[5]).toMatchObject({ city: null, country: null });
  });

  it("read each visit with its names, its place and its position", async () => {
    const visits = valueOf(await setUp().client.visits(FRIDAY));

    expect(visits.map((visit) => [visit.displayName, visit.hasPlace])).toEqual([
      ["Southgate Charging Hub", true],
      ["Harbourline Depot", true],
      ["Suggested place", true],
      ["Unknown Location", false],
    ]);
    expect(visits[1]).toEqual({
      arrivedAt: new Date("2026-12-11T07:05:00.000Z"),
      leftAt: new Date("2026-12-11T12:05:00.000Z"),
      displayName: "Harbourline Depot",
      locationLabel: "Woolston",
      hasPlace: true,
      coordinates: { latitude: -43.553012, longitude: 172.683421 },
    });
    expect(visits[3]?.coordinates).toEqual({
      latitude: -43.56011,
      longitude: 172.64012,
    });
  });

  it("take an area for no place and its position when the visit has no center", async () => {
    const server = serveDawarich(new FakeCatalogServer(), {
      visits: jsonReply([
        {
          started_at: "2026-12-11T09:00:00Z",
          ended_at: "2026-12-11T09:30:00Z",
          display_name: "Old area",
          location_label: null,
          center: null,
          place: {
            id: null,
            name: "Old area",
            latitude: -43.5,
            longitude: 172.6,
          },
        },
      ]),
    });

    expect(valueOf(await setUp(server).client.visits(FRIDAY))).toEqual([
      expect.objectContaining({
        hasPlace: false,
        coordinates: { latitude: -43.5, longitude: 172.6 },
      }),
    ]);
  });

  it("read the statistics of every year, month by month in kilometres", async () => {
    const stats = valueOf(await setUp().client.yearStats());

    expect(stats.map((year) => year.year)).toEqual([2026, 2025]);
    expect(stats[0]?.distanceKm).toBe(10_120);
    expect(stats[0]?.monthKm).toEqual([
      820, 790, 905, 860, 912, 870, 655, 701, 930, 925, 905, 141,
    ]);
  });

  it("follow the pages Dawarich announces", async () => {
    const server = new FakeCatalogServer();
    const features = (dawarichFixture("tracks") as { features: unknown[] })
      .features;
    server
      .on(tracksUrl(DAWARICH_TEST_URL, FRIDAY, 1), {
        ...jsonReply({
          type: "FeatureCollection",
          features: features.slice(0, 2),
        }),
        headers: { "X-Total-Pages": "2" },
      })
      .on(tracksUrl(DAWARICH_TEST_URL, FRIDAY, 2), {
        ...jsonReply({
          type: "FeatureCollection",
          features: features.slice(2),
        }),
        headers: { "X-Total-Pages": "2" },
      });

    expect(valueOf(await setUp(server).client.drives(FRIDAY))).toHaveLength(4);
    expect(server.requests).toHaveLength(2);
  });

  it("stops after ten pages", async () => {
    const server = new FakeCatalogServer().onUrlsStarting(
      `${DAWARICH_TEST_URL}/api/v1/points`,
      () => ({ ...jsonReply([]), headers: { "X-Total-Pages": "50" } }),
    );

    expect(await setUp(server).client.positions(FRIDAY)).toEqual({
      kind: "failed",
      failure: "unexpected_response",
      detail: `answered more than ${String(PAGES_MAX)} pages`,
    });
    expect(server.requests).toHaveLength(PAGES_MAX);
  });
});

describe("the failures of Dawarich", () => {
  it.each([
    [emptyReply(401), "key_refused", "answered 401"],
    [blockedHostReply(), "refused", "answered 403"],
    [textReply("Internal Server Error", 500), "server_error", "answered 500"],
    [textReply("Bad gateway", 502), "server_error", "answered 502"],
    [
      jsonReply({ error: "payment_required" }, 402),
      "unexpected_response",
      "answered 402",
    ],
    [textReply("Not found", 404), "unexpected_response", "answered 404"],
    [
      textReply("not json"),
      "unexpected_response",
      "answered an unreadable body",
    ],
    [
      jsonReply({ data: [] }),
      "unexpected_response",
      "answered an unreadable body",
    ],
  ] as const)("read an answer as %#: %s", async (reply, failure, detail) => {
    const server = serveDawarich(new FakeCatalogServer(), { tracks: reply });

    expect(await setUp(server).client.drives(FRIDAY)).toEqual({
      kind: "failed",
      failure,
      detail,
    });
  });

  it("tell a time-out from a network that cannot be reached", async () => {
    const server = serveDawarich(new FakeCatalogServer(), { stats: "timeout" });
    const { client } = setUp(server);

    expect(await client.yearStats()).toEqual({
      kind: "failed",
      failure: "timed_out",
      detail: "no answer within 8000 ms",
    });

    server.networkCut = true;

    expect(await client.visits(FRIDAY)).toEqual({
      kind: "failed",
      failure: "unreachable",
      detail: "could not be reached",
    });
  });

  it("never repeat the key or the address, even when the failure quotes them", async () => {
    const quoting = [
      jsonReply({ error: `invalid key ${DAWARICH_TEST_KEY}` }, 401),
      textReply(`Blocked hosts: ${DAWARICH_TEST_URL}`, 403),
      textReply(`key=${DAWARICH_TEST_KEY}`, 500),
    ];
    for (const reply of quoting) {
      const server = serveDawarich(new FakeCatalogServer(), { visits: reply });
      const report = JSON.stringify(await setUp(server).client.visits(FRIDAY));

      expect(report).not.toContain(DAWARICH_TEST_KEY);
      expect(report).not.toContain("dawarich.test");
    }
    const failing = new DawarichClient({
      fetch: () =>
        Promise.reject(new Error(`connect failed with ${DAWARICH_TEST_KEY}`)),
      baseUrl: DAWARICH_TEST_URL,
      apiKey: DAWARICH_TEST_KEY,
      timeoutMilliseconds: DAWARICH_TIMEOUT_MILLISECONDS,
    });

    expect(JSON.stringify(await failing.drives(FRIDAY))).not.toContain(
      DAWARICH_TEST_KEY,
    );
  });
});
