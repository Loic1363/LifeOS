import type { Clock } from "../../application/clock.js";
import { CachedRoadSource } from "../../application/road/cached-road-source.js";
import {
  type RoadAccess,
  type RoadLog,
  UNCONFIGURED_ROAD,
  configuredRoad,
} from "../../application/road/road-source.js";
import type { FetchFunction } from "../../infrastructure/catalogs/catalog-http.js";
import { createRoadSource } from "../../infrastructure/road/create-road-source.js";
import {
  ROAD_DATA_SOURCE_VARIABLE,
  type RoadConfiguration,
  missingDawarichSettings,
} from "../configuration/road-configuration.js";

export interface RoadAccessParts {
  readonly configuration: RoadConfiguration;
  readonly clock: Clock;
  readonly log: RoadLog;
  readonly notice: (message: string) => void;
  readonly fetch?: FetchFunction;
}

export function roadNoticeOf(configuration: RoadConfiguration): string | null {
  if (configuration.source === "demo") {
    return `${ROAD_DATA_SOURCE_VARIABLE} is demo: road data comes from the fictional demo source`;
  }
  const missing = missingDawarichSettings(configuration);
  if (missing.length === 0) {
    return null;
  }
  return `${missing.join(" and ")} ${missing.length === 1 ? "is" : "are"} not set: road data is not shown`;
}

export function createRoadAccess(parts: RoadAccessParts): RoadAccess {
  const notice = roadNoticeOf(parts.configuration);
  if (notice !== null) {
    parts.notice(notice);
  }
  const source = createRoadSource({
    mode: parts.configuration.source,
    dawarichUrl: parts.configuration.dawarichUrl,
    dawarichApiKey: parts.configuration.dawarichApiKey,
    clock: parts.clock,
    ...(parts.fetch === undefined ? {} : { fetch: parts.fetch }),
  });
  return source === null
    ? UNCONFIGURED_ROAD
    : configuredRoad(new CachedRoadSource(source, parts.clock, parts.log));
}
