import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { type IsoWeek, isoWeekOf } from "../../domain/calendar/iso-week.js";
import {
  type DatedFigures,
  type DriveFigures,
  type RoadFigures,
  dailyFigures,
  figuresOn,
  totalOf,
} from "../../domain/road/drives.js";
import { type RoadCity, citiesPassed } from "../../domain/road/road-cities.js";
import {
  type CalendarMonth,
  dayRange,
  monthOf,
  monthPeriod,
  monthsEqual,
  periodRange,
  weekPeriodOf,
} from "../../domain/road/road-periods.js";
import { type RoadStop, roadStops } from "../../domain/road/road-stops.js";
import { yearDistanceMeters } from "../../domain/road/road-year.js";
import { type TrackLine, trackLines } from "../../domain/road/track-lines.js";
import { simplifiedLines } from "../../domain/road/track-simplification.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate, today } from "../day-log/day-date.js";
import type {
  RoadAccess,
  RoadFailure,
  RoadRead,
  RoadSource,
  RoadSourceName,
} from "./road-source.js";

export interface RoadPeriods {
  readonly week: {
    readonly isoWeek: IsoWeek;
    readonly days: readonly DatedFigures[];
  };
  readonly month: RoadFigures & { readonly month: CalendarMonth };
  readonly year: { readonly year: number; readonly distanceMeters: number };
}

export type RoadDay =
  | { readonly state: "not_configured"; readonly date: CalendarDate }
  | {
      readonly state: "unavailable";
      readonly date: CalendarDate;
      readonly failure: RoadFailure;
    }
  | {
      readonly state: "empty";
      readonly date: CalendarDate;
      readonly source: RoadSourceName;
      readonly periods: RoadPeriods;
    }
  | {
      readonly state: "ready";
      readonly date: CalendarDate;
      readonly source: RoadSourceName;
      readonly day: DriveFigures;
      readonly lines: readonly TrackLine[];
      readonly stops: readonly RoadStop[];
      readonly cities: readonly RoadCity[];
      readonly periods: RoadPeriods;
    };

type Read = RoadRead<unknown>;

function firstFailure(reads: readonly (Read | null)[]): RoadFailure | null {
  for (const read of reads) {
    if (read?.kind === "failed") {
      return read.failure;
    }
  }
  return null;
}

function valueOf<T>(read: RoadRead<T>): T {
  if (read.kind === "failed") {
    throw new Error("A failed road read has no value");
  }
  return read.value;
}

export class GetRoadDay {
  constructor(
    private readonly access: RoadAccess,
    private readonly clock: Clock,
  ) {}

  async execute(dateText: string): Promise<RoadDay> {
    const date = requirePastOrPresentDate(dateText, this.clock);
    if (!this.access.configured) {
      return { state: "not_configured", date };
    }
    return this.readDay(this.access.source, date);
  }

  private async readDay(
    source: RoadSource,
    date: CalendarDate,
  ): Promise<RoadDay> {
    const month = monthOf(date);
    const currentMonth = monthOf(today(this.clock));
    const week = weekPeriodOf(date);
    const sameMonth = monthsEqual(month, currentMonth);
    const needsCurrentMonth = date.year === currentMonth.year && !sameMonth;
    const [
      weekDrives,
      monthDrives,
      currentMonthDrives,
      positions,
      visits,
      stats,
    ] = await Promise.all([
      source.drives(periodRange(week)),
      source.drives(periodRange(monthPeriod(month))),
      needsCurrentMonth
        ? source.drives(periodRange(monthPeriod(currentMonth)))
        : null,
      source.positions(dayRange(date)),
      source.visits(dayRange(date)),
      source.yearStats(),
    ]);
    const failure = firstFailure([
      weekDrives,
      monthDrives,
      currentMonthDrives,
      positions,
      visits,
      stats,
    ]);
    if (failure !== null) {
      return { state: "unavailable", date, failure };
    }
    const monthDays = dailyFigures(valueOf(monthDrives), monthPeriod(month));
    const monthTotal = totalOf(monthDays);
    const currentMonthTotal =
      currentMonthDrives === null
        ? monthTotal
        : totalOf(
            dailyFigures(
              valueOf(currentMonthDrives),
              monthPeriod(currentMonth),
            ),
          );
    const periods: RoadPeriods = {
      week: {
        isoWeek: isoWeekOf(date),
        days: dailyFigures(valueOf(weekDrives), week),
      },
      month: { month, ...monthTotal },
      year: {
        year: date.year,
        distanceMeters: yearDistanceMeters({
          year: date.year,
          currentMonth,
          currentMonthMeters: currentMonthTotal.distanceMeters,
          stats: valueOf(stats),
        }),
      },
    };
    const day = figuresOn(monthDays, date);
    const dayPositions = valueOf(positions);
    if (day.drives === 0 && dayPositions.length === 0) {
      return { state: "empty", date, source: source.name, periods };
    }
    return {
      state: "ready",
      date,
      source: source.name,
      day,
      lines: simplifiedLines(trackLines(dayPositions)),
      stops: roadStops(valueOf(visits)),
      cities: citiesPassed(dayPositions),
      periods,
    };
  }
}
