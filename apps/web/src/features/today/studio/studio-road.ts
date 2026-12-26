import type { RoadStop } from "@lifeos/contracts";
import type { Wording } from "../../../style";
import type { DayBar, RouteLine, RoutePoint } from "../../../ui";
import { periodsView, type DrivenDay } from "../atlas/atlas-road";

export const HOME_RADIUS_METRES = 150;

const EARTH_RADIUS_METRES = 6_371_000;
const SAME_PLACE_DECIMALS = 4;
const DEGREES_PER_HALF_TURN = 180;
const HOME_KEY = "home";

export interface TodayPlace extends RoutePoint {
  readonly key: string;
  readonly name: string | null;
  readonly home: boolean;
}

export interface RoadFigure {
  readonly key: "distance" | "driving" | "stops";
  readonly value: string;
  readonly unit: string | null;
  readonly label: string;
}

export interface RoadTotal {
  readonly key: "week" | "month" | "year";
  readonly name: string;
  readonly distance: string;
}

export interface RoadRow {
  readonly figures: readonly RoadFigure[];
  readonly weekName: string;
  readonly bars: readonly DayBar[];
  readonly totals: readonly RoadTotal[];
}

const radians = (degrees: number): number =>
  (degrees * Math.PI) / DEGREES_PER_HALF_TURN;

export function metresBetween(first: RoutePoint, second: RoutePoint): number {
  const latitudeChange = radians(second.latitude - first.latitude);
  const longitudeChange = radians(second.longitude - first.longitude);
  const along =
    Math.sin(latitudeChange / 2) ** 2 +
    Math.cos(radians(first.latitude)) *
      Math.cos(radians(second.latitude)) *
      Math.sin(longitudeChange / 2) ** 2;
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.min(1, Math.sqrt(along)));
}

function placeKeyOf({ latitude, longitude }: RoutePoint): string {
  return [latitude, longitude]
    .map((degrees) => degrees.toFixed(SAME_PLACE_DECIMALS))
    .join();
}

function stopPlaces(stops: readonly RoadStop[]): readonly TodayPlace[] {
  const places = new Map<string, TodayPlace>();
  for (const stop of stops) {
    const { latitude, longitude } = stop;
    if (latitude === null || longitude === null) {
      continue;
    }
    const key = placeKeyOf({ latitude, longitude });
    const name = stop.named ? stop.name : null;
    const known = places.get(key);
    if (known === undefined) {
      places.set(key, { key, latitude, longitude, name, home: false });
    } else if (known.name === null && name !== null) {
      places.set(key, { ...known, name });
    }
  }
  return [...places.values()];
}

function nearestWithin(
  places: readonly TodayPlace[],
  point: RoutePoint,
  radius: number,
): TodayPlace | undefined {
  let nearest: TodayPlace | undefined;
  let nearestDistance = radius;
  for (const place of places) {
    const distance = metresBetween(place, point);
    if (distance <= nearestDistance) {
      nearest = place;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function todayPlacesOf(
  lines: readonly RouteLine[],
  stops: readonly RoadStop[],
  wording: Wording,
): readonly TodayPlace[] {
  const places = stopPlaces(stops);
  const start = lines[0]?.[0];
  if (start === undefined) {
    return places;
  }
  const home = nearestWithin(places, start, HOME_RADIUS_METRES);
  if (home !== undefined) {
    return places.map((place) =>
      place === home ? { ...place, home: true } : place,
    );
  }
  return [
    {
      key: HOME_KEY,
      latitude: start.latitude,
      longitude: start.longitude,
      name: wording.messages.studioToday.road.home,
      home: true,
    },
    ...places,
  ];
}

function figuresOf(day: DrivenDay, wording: Wording): readonly RoadFigure[] {
  if (day.state !== "ready") {
    return [];
  }
  const { distanceParts, formatDuration, formatFigure } = wording.formats;
  const words = wording.messages.studioToday.road;
  const distance = distanceParts(day.day.distanceMeters);
  const stops = day.stops.length;
  return [
    {
      key: "distance",
      value: distance.value,
      unit: distance.unit,
      label: words.onTheRoad,
    },
    {
      key: "driving",
      value: formatDuration(day.day.durationSeconds),
      unit: null,
      label: words.driving,
    },
    {
      key: "stops",
      value: formatFigure(stops),
      unit: null,
      label: stops === 1 ? words.oneStop : words.stops,
    },
  ];
}

export function roadRow(day: DrivenDay, wording: Wording): RoadRow {
  const { formatWholeKilometres } = wording.formats;
  const words = wording.messages.studioToday.road;
  const periods = periodsView(day, wording);
  const weekMetres = day.week.days.reduce(
    (total, { distanceMeters }) => total + distanceMeters,
    0,
  );
  return {
    figures: figuresOf(day, wording),
    weekName: periods.week,
    bars: periods.days,
    totals: [
      {
        key: "week",
        name: words.week,
        distance: formatWholeKilometres(weekMetres),
      },
      {
        key: "month",
        name: words.month,
        distance: formatWholeKilometres(day.month.distanceMeters),
      },
      {
        key: "year",
        name: words.year,
        distance: formatWholeKilometres(day.year.distanceMeters),
      },
    ],
  };
}
