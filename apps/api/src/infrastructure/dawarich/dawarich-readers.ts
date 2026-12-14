import type { Drive } from "../../domain/road/drives.js";
import {
  type Coordinates,
  isCoordinates,
} from "../../domain/road/coordinates.js";
import type { RoadVisit } from "../../domain/road/road-stops.js";
import {
  MONTHS_PER_YEAR,
  type RoadYearStats,
} from "../../domain/road/road-year.js";
import type { RoadPosition } from "../../domain/road/track-lines.js";
import {
  type JsonObject,
  asObject,
  objectsOf,
  readNumber,
  readString,
} from "../garmin/json-reader.js";

export const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
] as const;

const MILLISECONDS_PER_SECOND = 1000;

function instantOf(text: string | null): Date | null {
  if (text === null) {
    return null;
  }
  const instant = new Date(text);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

function numberOf(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function coordinatesOf(object: JsonObject | null): Coordinates | null {
  if (object === null) {
    return null;
  }
  const latitude = numberOf(object["latitude"]);
  const longitude = numberOf(object["longitude"]);
  return latitude !== null &&
    longitude !== null &&
    isCoordinates(latitude, longitude)
    ? { latitude, longitude }
    : null;
}

function driveOf(feature: JsonObject): Drive[] {
  const properties = asObject(feature["properties"]);
  if (properties === null) {
    return [];
  }
  const startedAt = instantOf(readString(properties, "start_at"));
  const endedAt = instantOf(readString(properties, "end_at"));
  const distanceMeters = readNumber(properties, "distance");
  if (
    startedAt === null ||
    endedAt === null ||
    distanceMeters === null ||
    distanceMeters < 0 ||
    endedAt < startedAt
  ) {
    return [];
  }
  const duration = readNumber(properties, "duration");
  return [
    {
      startedAt,
      endedAt,
      distanceMeters,
      durationSeconds:
        duration !== null && duration >= 0
          ? duration
          : (endedAt.getTime() - startedAt.getTime()) / MILLISECONDS_PER_SECOND,
    },
  ];
}

export function readDrives(body: unknown): readonly Drive[] | null {
  const collection = asObject(body);
  if (collection === null || !Array.isArray(collection["features"])) {
    return null;
  }
  return objectsOf(collection["features"]).flatMap(driveOf);
}

function positionOf(point: JsonObject): RoadPosition[] {
  const coordinates = coordinatesOf(point);
  const timestamp = readNumber(point, "timestamp");
  if (coordinates === null || timestamp === null) {
    return [];
  }
  const trackId = readNumber(point, "track_id");
  return [
    {
      ...coordinates,
      at: new Date(timestamp * MILLISECONDS_PER_SECOND),
      trackId,
      city: readString(point, "city"),
      country:
        readString(point, "country_name") ?? readString(point, "country"),
    },
  ];
}

export function readPositions(body: unknown): readonly RoadPosition[] | null {
  return Array.isArray(body) ? objectsOf(body).flatMap(positionOf) : null;
}

function visitOf(visit: JsonObject): RoadVisit[] {
  const arrivedAt = instantOf(readString(visit, "started_at"));
  const leftAt = instantOf(readString(visit, "ended_at"));
  if (arrivedAt === null || leftAt === null) {
    return [];
  }
  const place = asObject(visit["place"]);
  const hasPlace = place !== null && readNumber(place, "id") !== null;
  return [
    {
      arrivedAt,
      leftAt,
      displayName:
        readString(visit, "display_name") ?? readString(visit, "name"),
      locationLabel: readString(visit, "location_label"),
      hasPlace,
      coordinates:
        (hasPlace ? coordinatesOf(place) : null) ??
        coordinatesOf(asObject(visit["center"])) ??
        coordinatesOf(place),
    },
  ];
}

export function readVisits(body: unknown): readonly RoadVisit[] | null {
  return Array.isArray(body) ? objectsOf(body).flatMap(visitOf) : null;
}

function yearOf(entry: JsonObject): RoadYearStats[] {
  const year = readNumber(entry, "year");
  if (year === null || !Number.isInteger(year)) {
    return [];
  }
  const months = asObject(entry["monthlyDistanceKm"]);
  const monthKm = MONTH_NAMES.map((name) =>
    months === null ? 0 : Math.max(0, readNumber(months, name) ?? 0),
  );
  return [
    {
      year,
      distanceKm: Math.max(0, readNumber(entry, "totalDistanceKm") ?? 0),
      monthKm: monthKm.slice(0, MONTHS_PER_YEAR),
    },
  ];
}

export function readYearStats(body: unknown): readonly RoadYearStats[] | null {
  const stats = asObject(body);
  if (stats === null || !Array.isArray(stats["yearlyStats"])) {
    return null;
  }
  return objectsOf(stats["yearlyStats"]).flatMap(yearOf);
}
