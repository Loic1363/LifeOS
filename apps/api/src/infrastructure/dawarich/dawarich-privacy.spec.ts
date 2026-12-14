import { describe, expect, it } from "vitest";
import {
  DAWARICH_TEST_KEY,
  DAWARICH_TEST_URL,
  blockedHostReply,
  emptyReply,
  fixtureSecrets,
  serveDawarich,
} from "../../../test/dawarich-server.js";
import {
  type CatalogReply,
  FakeCatalogServer,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { CachedRoadSource } from "../../application/road/cached-road-source.js";
import { GetRoadDay } from "../../application/road/get-road-day.js";
import { configuredRoad } from "../../application/road/road-source.js";
import {
  DAWARICH_TIMEOUT_MILLISECONDS,
  DawarichClient,
} from "./dawarich-client.js";

const NOON_ON_SATURDAY = new Date("2026-12-12T12:00:00Z");

const FAILING_REPLIES: readonly (CatalogReply | "timeout")[] = [
  emptyReply(401),
  jsonReply({ error: `bad key ${DAWARICH_TEST_KEY}` }, 401),
  blockedHostReply(),
  textReply(`Blocked hosts: ${DAWARICH_TEST_URL} at -43.55301,172.68342`, 403),
  textReply("Internal Server Error", 500),
  textReply("not json"),
  "timeout",
];

function roadDayWith(server: FakeCatalogServer, warnings: string[]) {
  const clock = new FixedClock(NOON_ON_SATURDAY);
  const source = new CachedRoadSource(
    new DawarichClient({
      fetch: server.fetch,
      baseUrl: DAWARICH_TEST_URL,
      apiKey: DAWARICH_TEST_KEY,
      timeoutMilliseconds: DAWARICH_TIMEOUT_MILLISECONDS,
    }),
    clock,
    { warn: (message) => warnings.push(message) },
  );
  return new GetRoadDay(configuredRoad(source), clock);
}

function expectNothingPrivate(text: string): void {
  for (const secret of fixtureSecrets()) {
    expect(text).not.toContain(secret);
  }
}

describe("what LifeOS writes about Dawarich", () => {
  it.each(["tracks", "points", "visits", "stats"] as const)(
    "names the call and the reason when %s fails, and nothing private",
    async (endpoint) => {
      for (const reply of FAILING_REPLIES) {
        const warnings: string[] = [];
        const server = serveDawarich(new FakeCatalogServer(), {
          [endpoint]: reply,
        });

        const day = await roadDayWith(server, warnings).execute("2026-12-11");

        expect(day.state).toBe("unavailable");
        expect(warnings).toHaveLength(endpoint === "tracks" ? 2 : 1);
        for (const warning of warnings) {
          expect(warning).toMatch(new RegExp(`^Dawarich ${endpoint}: `));
        }
        expectNothingPrivate(warnings.join("\n"));
        expectNothingPrivate(JSON.stringify(day));
      }
    },
  );

  it("writes nothing when every call succeeds", async () => {
    const warnings: string[] = [];

    const day = await roadDayWith(serveDawarich(), warnings).execute(
      "2026-12-11",
    );

    expect(day.state).toBe("ready");
    expect(warnings).toEqual([]);
  });

  it("writes nothing private when the network cannot be reached", async () => {
    const warnings: string[] = [];
    const server = serveDawarich();
    server.networkCut = true;

    await roadDayWith(server, warnings).execute("2026-12-11");

    expect(warnings.length).toBeGreaterThan(0);
    expect(
      warnings.every((line) => line.endsWith("could not be reached")),
    ).toBe(true);
    expectNothingPrivate(warnings.join("\n"));
  });
});
