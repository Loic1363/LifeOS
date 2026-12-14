import { type Coordinates, roundedCoordinates } from "./coordinates.js";

export interface RoadVisit {
  readonly arrivedAt: Date;
  readonly leftAt: Date;
  readonly displayName: string | null;
  readonly locationLabel: string | null;
  readonly hasPlace: boolean;
  readonly coordinates: Coordinates | null;
}

export interface RoadStop {
  readonly name: string | null;
  readonly named: boolean;
  readonly arrivedAt: Date;
  readonly leftAt: Date;
  readonly coordinates: Coordinates | null;
}

export const DEFAULT_PLACE_NAMES: readonly string[] = [
  "Suggested place",
  "Unknown Location",
];

function meaningful(name: string | null): string | null {
  const trimmed = name?.trim() ?? "";
  return trimmed === "" || DEFAULT_PLACE_NAMES.includes(trimmed)
    ? null
    : trimmed;
}

export function stopName(visit: RoadVisit): string | null {
  const label = meaningful(visit.locationLabel);
  return visit.hasPlace ? (meaningful(visit.displayName) ?? label) : label;
}

export function roadStops(visits: readonly RoadVisit[]): readonly RoadStop[] {
  return [...visits]
    .sort((left, right) => left.arrivedAt.getTime() - right.arrivedAt.getTime())
    .map((visit) => ({
      name: stopName(visit),
      named: visit.hasPlace,
      arrivedAt: visit.arrivedAt,
      leftAt: visit.leftAt,
      coordinates:
        visit.coordinates === null
          ? null
          : roundedCoordinates(visit.coordinates),
    }));
}
