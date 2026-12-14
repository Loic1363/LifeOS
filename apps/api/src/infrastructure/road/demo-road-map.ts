import type { Coordinates } from "../../domain/road/coordinates.js";

export const DEMO_COUNTRY = "New Zealand";

export type DemoPlaceKey = "home" | "depot" | "charging" | "site" | "lincoln";
export type DemoStopKey = Exclude<DemoPlaceKey, "home">;

export interface DemoWaypoint extends Coordinates {
  readonly city: string;
}

export interface DemoPlace {
  readonly displayName: string;
  readonly locationLabel: string;
  readonly hasPlace: boolean;
  readonly coordinates: Coordinates;
}

function waypoint(
  latitude: number,
  longitude: number,
  city: string,
): DemoWaypoint {
  return { latitude, longitude, city };
}

const HOME = waypoint(-43.58512, 172.57031, "Christchurch");
const DEPOT = waypoint(-43.55301, 172.68342, "Christchurch");
const CHARGING = waypoint(-43.54321, 172.52511, "Christchurch");
const SITE = waypoint(-43.30452, 172.59531, "Rangiora");
const LINCOLN = waypoint(-43.64003, 172.48612, "Lincoln");

export const DEMO_PLACES: Readonly<Record<DemoStopKey, DemoPlace>> = {
  depot: {
    displayName: "Harbourline Depot",
    locationLabel: "Woolston",
    hasPlace: true,
    coordinates: DEPOT,
  },
  charging: {
    displayName: "Southgate Charging Hub",
    locationLabel: "Hornby",
    hasPlace: true,
    coordinates: CHARGING,
  },
  site: {
    displayName: "Riverbend Site",
    locationLabel: "Rangiora",
    hasPlace: true,
    coordinates: SITE,
  },
  lincoln: {
    displayName: "Unknown Location",
    locationLabel: "Lincoln",
    hasPlace: false,
    coordinates: LINCOLN,
  },
};

const ROUTES: Readonly<Record<string, readonly DemoWaypoint[]>> = {
  "home>depot": [
    HOME,
    waypoint(-43.57011, 172.59612, "Christchurch"),
    waypoint(-43.56702, 172.62411, "Christchurch"),
    waypoint(-43.55512, 172.65604, "Christchurch"),
    DEPOT,
  ],
  "depot>site": [
    DEPOT,
    waypoint(-43.52011, 172.67003, "Christchurch"),
    waypoint(-43.47012, 172.64511, "Christchurch"),
    waypoint(-43.40012, 172.65503, "Kaiapoi"),
    waypoint(-43.38011, 172.65702, "Kaiapoi"),
    waypoint(-43.33504, 172.61802, "Rangiora"),
    SITE,
  ],
  "depot>charging": [
    DEPOT,
    waypoint(-43.54503, 172.64011, "Christchurch"),
    waypoint(-43.54012, 172.59013, "Christchurch"),
    CHARGING,
  ],
  "charging>home": [
    CHARGING,
    waypoint(-43.56512, 172.54513, "Christchurch"),
    HOME,
  ],
  "home>lincoln": [
    HOME,
    waypoint(-43.59003, 172.50013, "Christchurch"),
    waypoint(-43.59512, 172.43012, "Rolleston"),
    waypoint(-43.59011, 172.38302, "Rolleston"),
    waypoint(-43.61502, 172.42011, "Rolleston"),
    LINCOLN,
  ],
  "lincoln>home": [LINCOLN, waypoint(-43.61011, 172.51512, "Prebbleton"), HOME],
};

export function demoRoute(
  from: DemoPlaceKey,
  to: DemoPlaceKey,
): readonly DemoWaypoint[] {
  const forward = ROUTES[`${from}>${to}`];
  if (forward !== undefined) {
    return forward;
  }
  const backward = ROUTES[`${to}>${from}`];
  if (backward !== undefined) {
    return [...backward].reverse();
  }
  throw new Error(`The demo has no road from ${from} to ${to}`);
}
