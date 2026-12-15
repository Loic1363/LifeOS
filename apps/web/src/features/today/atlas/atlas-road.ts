import type {
  CalendarDateText,
  RoadDayResponse,
  RoadMapResponse,
  RoadReadyDay,
  RoadStop,
} from "@lifeos/contracts";
import { roadMapTilesAddress, toLocalDate } from "../../../data";
import {
  formatDate,
  formatDistance,
  formatDuration,
  formatFullMonthYear,
  formatTime,
  formatTimeSpan,
  formatWeekday,
  formatWeekName,
  formatWholeKilometres,
} from "../../../style";
import type { DayBar, MapBackground, RouteLine, RoutePoint } from "../../../ui";

export const ROAD_TITLE = "On the road";
export const ROAD_UNAVAILABLE = "Road data could not be read";
export const NO_DRIVE_TODAY = "No drive today";
export const NO_DRIVE_THIS_DAY = "No drive this day";
export const UNNAMED_STOP = "Stop";
export const NO_MAP_BACKGROUND = "Map background not installed";
export const SHOW_FEWER_STOPS = "Show fewer";
export const STOPS_SHOWN = 5;

const SEPARATOR = " · ";
const SAME_PLACE_DECIMALS = 4;

export type RoadSpan = "wide" | "beside" | "under";

export interface RoadLimits {
  readonly atlasHeroWide: number;
  readonly atlasHeroNarrow: number;
}

export function roadSpanAt(width: number, limits: RoadLimits): RoadSpan {
  if (width === 0 || width >= limits.atlasHeroWide) {
    return "wide";
  }
  return width < limits.atlasHeroNarrow ? "under" : "beside";
}

export interface RoadStopView {
  readonly key: string;
  readonly name: string;
  readonly named: boolean;
  readonly times: string;
}

export interface RoadTotalView {
  readonly name: string;
  readonly distance: string;
}

export interface RoadPeriodsView {
  readonly week: string;
  readonly days: readonly DayBar[];
  readonly totals: readonly RoadTotalView[];
}

export interface RoadRouteView {
  readonly lines: readonly RouteLine[];
  readonly places: readonly RoutePoint[];
  readonly label: string;
}

export type RoadView =
  | { readonly state: "hidden" }
  | { readonly state: "loading" }
  | { readonly state: "unavailable"; readonly message: string }
  | {
      readonly state: "empty";
      readonly message: string;
      readonly periods: RoadPeriodsView;
    }
  | {
      readonly state: "ready";
      readonly figures: string;
      readonly drives: string;
      readonly stops: readonly RoadStopView[];
      readonly route: RoadRouteView | null;
      readonly periods: RoadPeriodsView;
    };

type DrivenDay = Extract<RoadDayResponse, { state: "ready" | "empty" }>;

function localDayOf(instant: Date): string {
  return formatDate(instant);
}

export function stopTimes(stop: RoadStop): string {
  const arrived = new Date(stop.arrivedAt);
  const left = new Date(stop.leftAt);
  const departure = formatTime(left);
  return formatTimeSpan(
    formatTime(arrived),
    localDayOf(arrived) === localDayOf(left)
      ? departure
      : `${formatWeekday(left)} ${departure}`,
  );
}

function stopView(stop: RoadStop, index: number): RoadStopView {
  return {
    key: `${stop.arrivedAt}-${String(index)}`,
    name: stop.name ?? UNNAMED_STOP,
    named: stop.named && stop.name !== null,
    times: stopTimes(stop),
  };
}

export function placesOf(stops: readonly RoadStop[]): readonly RoutePoint[] {
  const places = new Map<string, RoutePoint>();
  for (const { latitude, longitude } of stops) {
    if (latitude === null || longitude === null) {
      continue;
    }
    const key = [latitude, longitude]
      .map((degrees) => degrees.toFixed(SAME_PLACE_DECIMALS))
      .join();
    if (!places.has(key)) {
      places.set(key, { latitude, longitude });
    }
  }
  return [...places.values()];
}

function countText(count: number, name: string): string {
  return `${String(count)} ${count === 1 ? name : `${name}s`}`;
}

export function drivesText(drives: number): string {
  return drives === 0 ? "No drive" : countText(drives, "drive");
}

function routeView(day: RoadReadyDay): RoadRouteView | null {
  if (day.track.lines.length === 0) {
    return null;
  }
  const places = placesOf(day.stops);
  const marked =
    places.length === 0
      ? ""
      : ` and ${countText(places.length, "place")} where you stopped`;
  return {
    lines: day.track.lines.map((line) =>
      line.map(([latitude, longitude]) => ({ latitude, longitude })),
    ),
    places,
    label: `Map of the day's track${marked}`,
  };
}

function periodsView(day: DrivenDay): RoadPeriodsView {
  return {
    week: formatWeekName(day.week.isoWeek),
    days: day.week.days.map(({ date, distanceMeters }) => {
      const weekday = formatWeekday(toLocalDate(date));
      return {
        key: date,
        label: weekday,
        text: `${weekday}, ${formatDistance(distanceMeters)}`,
        value: distanceMeters,
        highlighted: date === day.date,
      };
    }),
    totals: [
      {
        name: formatFullMonthYear(toLocalDate(`${day.month.month}-01`)),
        distance: formatWholeKilometres(day.month.distanceMeters),
      },
      {
        name: String(day.year.year),
        distance: formatWholeKilometres(day.year.distanceMeters),
      },
    ],
  };
}

export interface RoadAnswer {
  readonly day: RoadDayResponse | undefined;
  readonly failed: boolean;
  readonly knownNotConfigured: boolean;
  readonly today: CalendarDateText | undefined;
}

export function roadView({
  day,
  failed,
  knownNotConfigured,
  today,
}: RoadAnswer): RoadView {
  if (day === undefined) {
    if (knownNotConfigured) {
      return { state: "hidden" };
    }
    return failed
      ? { state: "unavailable", message: ROAD_UNAVAILABLE }
      : { state: "loading" };
  }
  switch (day.state) {
    case "not_configured":
      return { state: "hidden" };
    case "unavailable":
      return { state: "unavailable", message: ROAD_UNAVAILABLE };
    case "empty":
      return {
        state: "empty",
        message: day.date === today ? NO_DRIVE_TODAY : NO_DRIVE_THIS_DAY,
        periods: periodsView(day),
      };
    case "ready":
      return {
        state: "ready",
        figures: [
          formatDistance(day.day.distanceMeters),
          formatDuration(day.day.durationSeconds),
        ].join(SEPARATOR),
        drives: drivesText(day.day.drives),
        stops: day.stops.map(stopView),
        route: routeView(day),
        periods: periodsView(day),
      };
  }
}

export function moreStopsText(hidden: number): string {
  return `Show ${String(hidden)} more`;
}

export function mapBackgroundOf(
  map: RoadMapResponse,
  origin: string,
): MapBackground | null {
  return map.state === "missing"
    ? null
    : {
        tiles: roadMapTilesAddress(map.version, origin),
        minZoom: map.minZoom,
        maxZoom: map.maxZoom,
        bounds: map.bounds,
      };
}
