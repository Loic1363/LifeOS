import { readFileSync } from "node:fs";
import {
  type CatalogReply,
  FakeCatalogServer,
  jsonReply,
  textReply,
} from "./fake-catalog-server.js";

export const DAWARICH_TEST_URL = "http://dawarich.test:3000";
export const DAWARICH_TEST_KEY = "fake-dawarich-key-5c1d0e7f9a2b4c68";

export type DawarichEndpoint = "tracks" | "points" | "visits" | "stats";

export const DAWARICH_FIXTURE_FILES: Readonly<
  Record<DawarichEndpoint, string>
> = {
  tracks: "tracks-december.json",
  points: "points-2026-12-11.json",
  visits: "visits-2026-12-11.json",
  stats: "stats.json",
};

const ENDPOINT_PATHS: Readonly<Record<DawarichEndpoint, string>> = {
  tracks: "/api/v1/tracks",
  points: "/api/v1/points",
  visits: "/api/v1/visits",
  stats: "/api/v1/stats",
};

export function dawarichFixtureText(fileName: string): string {
  return readFileSync(
    new URL(`./dawarich-fixtures/${fileName}`, import.meta.url),
    { encoding: "utf8" },
  );
}

export function dawarichFixture(endpoint: DawarichEndpoint): unknown {
  return JSON.parse(
    dawarichFixtureText(DAWARICH_FIXTURE_FILES[endpoint]),
  ) as unknown;
}

export function blockedHostReply(): CatalogReply {
  return textReply(dawarichFixtureText("blocked-host.html"), 403);
}

export function emptyReply(status: number): CatalogReply {
  return { status, body: "", contentType: "text/plain" };
}

export function serveDawarich(
  server: FakeCatalogServer = new FakeCatalogServer(),
  replies: Partial<Record<DawarichEndpoint, CatalogReply | "timeout">> = {},
): FakeCatalogServer {
  for (const endpoint of Object.keys(ENDPOINT_PATHS) as DawarichEndpoint[]) {
    const reply = replies[endpoint] ?? jsonReply(dawarichFixture(endpoint));
    server.onUrlsStarting(
      `${DAWARICH_TEST_URL}${ENDPOINT_PATHS[endpoint]}`,
      () => reply,
    );
  }
  return server;
}

export function fixtureSecrets(): readonly string[] {
  const visits = dawarichFixtureText(DAWARICH_FIXTURE_FILES.visits);
  const points = dawarichFixtureText(DAWARICH_FIXTURE_FILES.points);
  const coordinates = [
    ...`${visits}${points}`.matchAll(/-?\d{2,3}\.\d{4,6}/g),
  ].map((match) => match[0]);
  return [
    DAWARICH_TEST_KEY,
    DAWARICH_TEST_URL,
    "dawarich.test",
    ...new Set(coordinates),
    "Harbourline Depot",
    "Southgate Charging Hub",
    "Woolston",
    "Hornby",
    "Halswell",
    "Christchurch",
    "Rolleston",
    "Fictional Quay",
  ];
}
