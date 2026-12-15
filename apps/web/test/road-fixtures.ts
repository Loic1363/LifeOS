import type {
  CalendarDateText,
  RoadEmptyDay,
  RoadMapResponse,
  RoadReadyDay,
  RoadStop,
} from "@lifeos/contracts";
import { addDays, isoWeekOf, isoWeekStart } from "../src/data";

const DAY_DISTANCES = [79_100, 46_200, 54_748, 20_300, 0, 0, 0];

export const DEPOT: RoadStop = {
  name: "Harbourline Depot",
  named: true,
  arrivedAt: "2026-11-11T07:05:00.000Z",
  leftAt: "2026-11-11T11:05:00.000Z",
  latitude: -43.55301,
  longitude: 172.68342,
};

export const LINCOLN: RoadStop = {
  name: "Lincoln",
  named: false,
  arrivedAt: "2026-11-11T11:40:00.000Z",
  leftAt: "2026-11-11T12:15:00.000Z",
  latitude: -43.64003,
  longitude: 172.48612,
};

export const INSTALLED_MAP: RoadMapResponse = {
  state: "installed",
  version: "v1",
  minZoom: 0,
  maxZoom: 12,
  bounds: { west: 172, south: -43.85, east: 173.1, north: -43.1 },
};

function periodsOf(date: CalendarDateText) {
  const isoWeek = isoWeekOf(date);
  const monday = isoWeekStart(isoWeek);
  return {
    week: {
      isoWeek,
      days: DAY_DISTANCES.map((distanceMeters, index) => ({
        date: addDays(monday, index),
        distanceMeters,
        durationSeconds: 0,
      })),
    },
    month: {
      month: date.slice(0, 7),
      distanceMeters: 613_740,
      durationSeconds: 43_200,
    },
    year: { year: Number(date.slice(0, 4)), distanceMeters: 14_187_740 },
  };
}

export function readyRoadDay(
  date: CalendarDateText,
  changes: Partial<RoadReadyDay> = {},
): RoadReadyDay {
  return {
    state: "ready",
    date,
    source: "demo",
    day: { distanceMeters: 65_210, durationSeconds: 4_320, drives: 3 },
    track: {
      lines: [
        [
          [-43.58512, 172.57031],
          [-43.55301, 172.68342],
        ],
        [
          [-43.55301, 172.68342],
          [-43.64003, 172.48612],
        ],
      ],
    },
    stops: [DEPOT, LINCOLN],
    cities: [{ name: "Christchurch", country: "New Zealand" }],
    ...periodsOf(date),
    ...changes,
  };
}

export function emptyRoadDay(date: CalendarDateText): RoadEmptyDay {
  return { state: "empty", date, source: "demo", ...periodsOf(date) };
}
