import {
  type CalendarDate,
  formatCalendarDate,
  toDayNumber,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";
import {
  TIME_ZONE,
  instantOfLocalTime,
} from "../../domain/calendar/local-day.js";
import { fnv1a } from "../../domain/numbers/fnv1a.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../domain/numbers/seeded-random.js";
import { distanceMeters } from "../../domain/road/coordinates.js";
import {
  type DemoPlaceKey,
  type DemoStopKey,
  type DemoWaypoint,
  demoRoute,
} from "./demo-road-map.js";

export interface DemoDrive {
  readonly trackId: number;
  readonly startedAt: Date;
  readonly endedAt: Date;
  readonly distanceMeters: number;
  readonly route: readonly DemoWaypoint[];
}

export interface DemoStay {
  readonly place: DemoStopKey;
  readonly arrivedAt: Date;
  readonly leftAt: Date;
}

export interface DemoDay {
  readonly drives: readonly DemoDrive[];
  readonly stays: readonly DemoStay[];
}

const MINUTES_PER_HOUR = 60;
const MILLISECONDS_PER_MINUTE = 60_000;
const METERS_PER_KILOMETER = 1000;
const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 7;
const TRACKS_PER_DAY = 10;

function routeLength(route: readonly DemoWaypoint[]): number {
  return route.reduce(
    (total, point, index) =>
      index === 0
        ? 0
        : total + distanceMeters(route[index - 1] ?? point, point),
    0,
  );
}

class DayPlanner {
  private minute = 0;
  private readonly drives: DemoDrive[] = [];
  private readonly stays: DemoStay[] = [];

  constructor(
    private readonly date: CalendarDate,
    private readonly random: SeededRandom,
  ) {}

  startAt(hour: number, latestDelayMinutes: number): this {
    this.minute =
      hour * MINUTES_PER_HOUR + this.random.integer(0, latestDelayMinutes);
    return this;
  }

  drive(from: DemoPlaceKey, to: DemoPlaceKey): this {
    const route = demoRoute(from, to);
    const length = routeLength(route);
    const speedKmh = this.random.between(38, 55);
    const minutes =
      (length / METERS_PER_KILOMETER / speedKmh) * MINUTES_PER_HOUR;
    this.drives.push({
      trackId: toDayNumber(this.date) * TRACKS_PER_DAY + this.drives.length,
      startedAt: this.at(this.minute),
      endedAt: this.at(this.minute + minutes),
      distanceMeters: Math.round(length),
      route,
    });
    this.minute += minutes;
    return this;
  }

  stay(place: DemoStopKey, minutes: number): this {
    this.stays.push({
      place,
      arrivedAt: this.at(this.minute),
      leftAt: this.at(this.minute + minutes),
    });
    this.minute += minutes;
    return this;
  }

  stayUntil(
    place: DemoStopKey,
    hour: number,
    latestDelayMinutes: number,
  ): this {
    const planned =
      hour * MINUTES_PER_HOUR + this.random.integer(0, latestDelayMinutes);
    return this.stay(place, Math.max(20, planned - this.minute));
  }

  plan(): DemoDay {
    return { drives: this.drives, stays: this.stays };
  }

  private at(minute: number): Date {
    const whole = Math.floor(minute);
    return new Date(
      instantOfLocalTime(this.date, whole, TIME_ZONE).getTime() +
        Math.round((minute - whole) * MILLISECONDS_PER_MINUTE),
    );
  }
}

function workday(
  planner: DayPlanner,
  random: SeededRandom,
  friday: boolean,
): void {
  planner.startAt(7, 35).drive("home", "depot");
  const midday = random.next();
  if (midday < 0.45) {
    planner
      .stayUntil("depot", 11, 45)
      .drive("depot", "site")
      .stay("site", random.integer(40, 90))
      .drive("site", "depot");
  } else if (midday < 0.7) {
    planner
      .stayUntil("depot", 12, 40)
      .drive("depot", "charging")
      .stay("charging", random.integer(25, 40))
      .drive("charging", "depot");
  }
  planner.stayUntil("depot", 16, 45);
  if (friday && random.chance(0.5)) {
    planner
      .drive("depot", "charging")
      .stay("charging", random.integer(25, 40))
      .drive("charging", "home");
  } else {
    planner.drive("depot", "home");
  }
}

export function demoDay(date: CalendarDate): DemoDay {
  const random = createSeededRandom(
    fnv1a(`lifeos-road-demo:${formatCalendarDate(date)}`),
  );
  const planner = new DayPlanner(date, random);
  const weekday = isoWeekday(date);
  if (weekday === SATURDAY) {
    if (random.chance(0.65)) {
      planner
        .startAt(9, 90)
        .drive("home", "lincoln")
        .stay("lincoln", random.integer(30, 60))
        .drive("lincoln", "home");
    }
  } else if (weekday === SUNDAY) {
    if (random.chance(0.3)) {
      planner
        .startAt(10, 120)
        .drive("home", "charging")
        .stay("charging", random.integer(25, 35))
        .drive("charging", "home");
    }
  } else {
    workday(planner, random, weekday === FRIDAY);
  }
  return planner.plan();
}
