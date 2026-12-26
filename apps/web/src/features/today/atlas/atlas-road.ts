import type {
  CalendarDateText,
  RoadDayResponse,
  RoadMapResponse,
  RoadReadyDay,
  RoadStop,
} from "@lifeos/contracts";
import { roadMapTilesAddress, toLocalDate } from "../../../data";
import { formatCapitalized, type Wording } from "../../../style";
import type { DayBar, MapBackground, RouteLine, RoutePoint } from "../../../ui";

export const STOPS_SHOWN = 5;

const SEPARATOR = " · ";
const SAME_PLACE_DECIMALS = 4;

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

export type DrivenDay = Extract<RoadDayResponse, { state: "ready" | "empty" }>;

export function stopTimes(stop: RoadStop, wording: Wording): string {
  const { formatTime, formatTimeSpan, formatWeekday } = wording.formats;
  const arrived = new Date(stop.arrivedAt);
  const left = new Date(stop.leftAt);
  const departure = formatTime(left);
  return formatTimeSpan(
    formatTime(arrived),
    arrived.toDateString() === left.toDateString()
      ? departure
      : `${formatWeekday(left)} ${departure}`,
  );
}

function stopView(
  stop: RoadStop,
  index: number,
  wording: Wording,
): RoadStopView {
  const words = wording.messages.today.road;
  return {
    key: `${stop.arrivedAt}-${String(index)}`,
    name: stop.name ?? words.stop,
    named: stop.named && stop.name !== null,
    times: stopTimes(stop, wording),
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

export function drivesText(drives: number, wording: Wording): string {
  const words = wording.messages.today.road;
  return drives === 0 ? words.noDrive : words.drives(drives);
}

function routeView(day: RoadReadyDay, wording: Wording): RoadRouteView | null {
  const words = wording.messages.today.road;
  if (day.track.lines.length === 0) {
    return null;
  }
  const places = placesOf(day.stops);
  return {
    lines: day.track.lines.map((line) =>
      line.map(([latitude, longitude]) => ({ latitude, longitude })),
    ),
    places,
    label:
      places.length === 0
        ? words.trackMap
        : words.trackMapWithPlaces(places.length),
  };
}

export function periodsView(day: DrivenDay, wording: Wording): RoadPeriodsView {
  const {
    formatDistance,
    formatFullMonthYear,
    formatWeekday,
    formatWeekName,
    formatWholeKilometres,
  } = wording.formats;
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
        name: formatCapitalized(
          formatFullMonthYear(toLocalDate(`${day.month.month}-01`)),
        ),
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

export function roadView(
  { day, failed, knownNotConfigured, today }: RoadAnswer,
  wording: Wording,
): RoadView {
  const { formatDistance, formatDuration } = wording.formats;
  const words = wording.messages.today.road;
  if (day === undefined) {
    if (knownNotConfigured) {
      return { state: "hidden" };
    }
    return failed
      ? { state: "unavailable", message: words.unavailable }
      : { state: "loading" };
  }
  switch (day.state) {
    case "not_configured":
      return { state: "hidden" };
    case "unavailable":
      return { state: "unavailable", message: words.unavailable };
    case "empty":
      return {
        state: "empty",
        message: day.date === today ? words.noDriveToday : words.noDriveThisDay,
        periods: periodsView(day, wording),
      };
    case "ready":
      return {
        state: "ready",
        figures: [
          formatDistance(day.day.distanceMeters),
          formatDuration(day.day.durationSeconds),
        ].join(SEPARATOR),
        drives: drivesText(day.day.drives, wording),
        stops: day.stops.map((stop, index) => stopView(stop, index, wording)),
        route: routeView(day, wording),
        periods: periodsView(day, wording),
      };
  }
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
