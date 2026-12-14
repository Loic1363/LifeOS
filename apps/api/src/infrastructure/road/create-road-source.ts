import type { Clock } from "../../application/clock.js";
import type { RoadSource } from "../../application/road/road-source.js";
import type { FetchFunction } from "../catalogs/catalog-http.js";
import {
  DAWARICH_TIMEOUT_MILLISECONDS,
  DawarichClient,
} from "../dawarich/dawarich-client.js";
import { DemoRoadSource } from "./demo-road-source.js";

export type RoadSourceMode = "dawarich" | "demo";

export interface RoadSourceSettings {
  readonly mode: RoadSourceMode;
  readonly dawarichUrl: string | null;
  readonly dawarichApiKey: string | null;
  readonly clock: Clock;
  readonly fetch?: FetchFunction;
}

export function createRoadSource(
  settings: RoadSourceSettings,
): RoadSource | null {
  if (settings.mode === "demo") {
    return new DemoRoadSource(settings.clock);
  }
  if (settings.dawarichUrl === null || settings.dawarichApiKey === null) {
    return null;
  }
  return new DawarichClient({
    fetch: settings.fetch ?? ((url, init) => fetch(url, init)),
    baseUrl: settings.dawarichUrl,
    apiKey: settings.dawarichApiKey,
    timeoutMilliseconds: DAWARICH_TIMEOUT_MILLISECONDS,
  });
}
