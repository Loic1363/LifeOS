import type { Clock } from "../../application/clock.js";
import {
  type RoadRead,
  type RoadSource,
  type RoadSourceName,
  readValue,
} from "../../application/road/road-source.js";
import {
  type CalendarDate,
  calendarDateRange,
  compareCalendarDates,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { localCalendarDate } from "../../domain/calendar/local-day.js";
import { distanceMeters } from "../../domain/road/coordinates.js";
import type { Drive } from "../../domain/road/drives.js";
import {
  type InstantRange,
  contains,
  overlapMilliseconds,
} from "../../domain/road/road-periods.js";
import type { RoadVisit } from "../../domain/road/road-stops.js";
import {
  MONTHS_PER_YEAR,
  type RoadYearStats,
} from "../../domain/road/road-year.js";
import type { RoadPosition } from "../../domain/road/track-lines.js";
import { type DemoDay, type DemoDrive, demoDay } from "./demo-road-days.js";
import {
  DEMO_COUNTRY,
  DEMO_PLACES,
  type DemoWaypoint,
} from "./demo-road-map.js";

export const DEMO_POSITION_STEP_SECONDS = 20;
export const DEMO_HISTORY_YEARS = 2;

const MILLISECONDS_PER_SECOND = 1000;
const METERS_PER_KILOMETER = 1000;

interface TimedDrive extends Drive {
  readonly source: DemoDrive;
}

function cutAt(drive: DemoDrive, now: Date): TimedDrive | null {
  const start = drive.startedAt.getTime();
  const end = drive.endedAt.getTime();
  if (start >= now.getTime()) {
    return null;
  }
  const share =
    end <= now.getTime() ? 1 : (now.getTime() - start) / (end - start);
  const endedAt = new Date(Math.min(end, now.getTime()));
  return {
    source: drive,
    startedAt: drive.startedAt,
    endedAt,
    distanceMeters: Math.round(drive.distanceMeters * share),
    durationSeconds: Math.round(
      (endedAt.getTime() - start) / MILLISECONDS_PER_SECOND,
    ),
  };
}

function pointAlong(
  route: readonly DemoWaypoint[],
  traveled: number,
): DemoWaypoint {
  let walked = 0;
  for (let index = 1; index < route.length; index += 1) {
    const from = route[index - 1];
    const to = route[index];
    if (from === undefined || to === undefined) {
      break;
    }
    const length = distanceMeters(from, to);
    if (walked + length >= traveled || index === route.length - 1) {
      const share =
        length === 0 ? 1 : Math.min(1, (traveled - walked) / length);
      return {
        latitude: from.latitude + (to.latitude - from.latitude) * share,
        longitude: from.longitude + (to.longitude - from.longitude) * share,
        city: share < 0.5 ? from.city : to.city,
      };
    }
    walked += length;
  }
  const last = route.at(-1);
  if (last === undefined) {
    throw new Error("A demo route has no point");
  }
  return last;
}

function positionsOf(drive: TimedDrive): readonly RoadPosition[] {
  const start = drive.startedAt.getTime();
  const fullSpan = drive.source.endedAt.getTime() - start;
  const end = drive.endedAt.getTime();
  const positions: RoadPosition[] = [];
  for (
    let time = start;
    time <= end;
    time += DEMO_POSITION_STEP_SECONDS * MILLISECONDS_PER_SECOND
  ) {
    const point = pointAlong(
      drive.source.route,
      (drive.source.distanceMeters * (time - start)) / fullSpan,
    );
    positions.push({
      at: new Date(time),
      latitude: point.latitude,
      longitude: point.longitude,
      trackId: drive.source.trackId,
      city: point.city,
      country: DEMO_COUNTRY,
    });
  }
  return positions;
}

function overlaps(drive: Drive, range: InstantRange): boolean {
  return (
    overlapMilliseconds({ start: drive.startedAt, end: drive.endedAt }, range) >
      0 || contains(range, drive.startedAt)
  );
}

export class DemoRoadSource implements RoadSource {
  readonly name: RoadSourceName = "demo";
  private readonly days = new Map<string, DemoDay>();

  constructor(private readonly clock: Clock) {}

  drives(range: InstantRange): Promise<RoadRead<readonly Drive[]>> {
    return Promise.resolve(
      readValue(
        this.drivesWithin(range).map((drive) => ({
          startedAt: drive.startedAt,
          endedAt: drive.endedAt,
          distanceMeters: drive.distanceMeters,
          durationSeconds: drive.durationSeconds,
        })),
      ),
    );
  }

  positions(range: InstantRange): Promise<RoadRead<readonly RoadPosition[]>> {
    return Promise.resolve(
      readValue(
        this.drivesWithin(range)
          .flatMap(positionsOf)
          .filter((position) => contains(range, position.at)),
      ),
    );
  }

  visits(range: InstantRange): Promise<RoadRead<readonly RoadVisit[]>> {
    const now = this.clock.now();
    return Promise.resolve(
      readValue(
        this.datesWithin(range)
          .flatMap((date) => this.dayOf(date).stays)
          .filter(
            (stay) =>
              stay.arrivedAt.getTime() < now.getTime() &&
              contains(range, stay.arrivedAt),
          )
          .map((stay) => {
            const place = DEMO_PLACES[stay.place];
            return {
              arrivedAt: stay.arrivedAt,
              leftAt: new Date(Math.min(stay.leftAt.getTime(), now.getTime())),
              displayName: place.displayName,
              locationLabel: place.locationLabel,
              hasPlace: place.hasPlace,
              coordinates: place.coordinates,
            };
          }),
      ),
    );
  }

  yearStats(): Promise<RoadRead<readonly RoadYearStats[]>> {
    const currentYear = localCalendarDate(this.clock.now()).year;
    const years = Array.from(
      { length: DEMO_HISTORY_YEARS },
      (_, index) => currentYear - index,
    );
    return Promise.resolve(readValue(years.map((year) => this.statsOf(year))));
  }

  private statsOf(year: number): RoadYearStats {
    const monthMeters = Array.from({ length: MONTHS_PER_YEAR }, () => 0);
    const range = {
      start: new Date(Date.UTC(year - 1, 11, 31)),
      end: new Date(Date.UTC(year + 1, 0, 2)),
    };
    for (const drive of this.drivesWithin(range)) {
      const date = localCalendarDate(drive.startedAt);
      if (date.year === year) {
        monthMeters[date.month - 1] =
          (monthMeters[date.month - 1] ?? 0) + drive.distanceMeters;
      }
    }
    const totalMeters = monthMeters.reduce((sum, meters) => sum + meters, 0);
    return {
      year,
      distanceKm: Math.floor(totalMeters / METERS_PER_KILOMETER),
      monthKm: monthMeters.map((meters) =>
        Math.floor(meters / METERS_PER_KILOMETER),
      ),
    };
  }

  private drivesWithin(range: InstantRange): readonly TimedDrive[] {
    const now = this.clock.now();
    return this.datesWithin(range)
      .flatMap((date) => this.dayOf(date).drives)
      .flatMap((drive) => {
        const timed = cutAt(drive, now);
        return timed !== null && overlaps(timed, range) ? [timed] : [];
      });
  }

  private datesWithin(range: InstantRange): readonly CalendarDate[] {
    const today = localCalendarDate(this.clock.now());
    const first = localCalendarDate(range.start);
    const historyStart = unsafeCalendarDate(
      today.year - DEMO_HISTORY_YEARS + 1,
      1,
      1,
    );
    const from =
      compareCalendarDates(first, historyStart) < 0 ? historyStart : first;
    const last = localCalendarDate(new Date(range.end.getTime() - 1));
    const to = compareCalendarDates(last, today) > 0 ? today : last;
    return compareCalendarDates(from, to) > 0
      ? []
      : calendarDateRange(from, to);
  }

  private dayOf(date: CalendarDate): DemoDay {
    const key = formatCalendarDate(date);
    const known = this.days.get(key);
    if (known !== undefined) {
      return known;
    }
    const day = demoDay(date);
    this.days.set(key, day);
    return day;
  }
}
