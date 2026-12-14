import type { Drive } from "../../domain/road/drives.js";
import type { InstantRange } from "../../domain/road/road-periods.js";
import type { RoadVisit } from "../../domain/road/road-stops.js";
import type { RoadYearStats } from "../../domain/road/road-year.js";
import type { RoadPosition } from "../../domain/road/track-lines.js";

export const ROAD_FAILURES = [
  "unreachable",
  "timed_out",
  "key_refused",
  "refused",
  "server_error",
  "unexpected_response",
] as const;

export type RoadFailure = (typeof ROAD_FAILURES)[number];

export const ROAD_SOURCE_NAMES = ["dawarich", "demo"] as const;

export type RoadSourceName = (typeof ROAD_SOURCE_NAMES)[number];

export type RoadRead<T> =
  | { readonly kind: "read"; readonly value: T }
  | {
      readonly kind: "failed";
      readonly failure: RoadFailure;
      readonly detail: string;
    };

export function readValue<T>(value: T): RoadRead<T> {
  return { kind: "read", value };
}

export function readFailure(
  failure: RoadFailure,
  detail: string,
): RoadRead<never> {
  return { kind: "failed", failure, detail };
}

export interface RoadSource {
  readonly name: RoadSourceName;
  drives(range: InstantRange): Promise<RoadRead<readonly Drive[]>>;
  positions(range: InstantRange): Promise<RoadRead<readonly RoadPosition[]>>;
  visits(range: InstantRange): Promise<RoadRead<readonly RoadVisit[]>>;
  yearStats(): Promise<RoadRead<readonly RoadYearStats[]>>;
}

export type RoadAccess =
  | { readonly configured: false }
  | { readonly configured: true; readonly source: RoadSource };

export const UNCONFIGURED_ROAD: RoadAccess = { configured: false };

export function configuredRoad(source: RoadSource): RoadAccess {
  return { configured: true, source };
}

export interface RoadLog {
  warn(message: string): void;
}

export const ROAD_ACCESS = Symbol("RoadAccess");
export const ROAD_LOG = Symbol("RoadLog");
