import {
  type CalendarDate,
  calendarDatesEqual,
} from "../calendar/calendar-date.js";
import { TIME_ZONE } from "../calendar/local-day.js";
import {
  type DatePeriod,
  type InstantRange,
  contains,
  dayRange,
  datesOf,
  overlapMilliseconds,
} from "./road-periods.js";

export interface Drive {
  readonly startedAt: Date;
  readonly endedAt: Date;
  readonly distanceMeters: number;
  readonly durationSeconds: number;
}

export interface RoadFigures {
  readonly distanceMeters: number;
  readonly durationSeconds: number;
}

export interface DriveFigures extends RoadFigures {
  readonly drives: number;
}

export interface DatedFigures extends DriveFigures {
  readonly date: CalendarDate;
}

export const NO_FIGURES: DriveFigures = {
  distanceMeters: 0,
  durationSeconds: 0,
  drives: 0,
};

function shareWithin(drive: Drive, range: InstantRange): number {
  const span = drive.endedAt.getTime() - drive.startedAt.getTime();
  if (span <= 0) {
    return contains(range, drive.startedAt) ? 1 : 0;
  }
  return (
    overlapMilliseconds({ start: drive.startedAt, end: drive.endedAt }, range) /
    span
  );
}

export function figuresWithin(
  drives: readonly Drive[],
  range: InstantRange,
): DriveFigures {
  let distanceMeters = 0;
  let durationSeconds = 0;
  let count = 0;
  for (const drive of drives) {
    const share = shareWithin(drive, range);
    if (share > 0) {
      distanceMeters += drive.distanceMeters * share;
      durationSeconds += drive.durationSeconds * share;
      count += 1;
    }
  }
  return {
    distanceMeters: Math.round(distanceMeters),
    durationSeconds: Math.round(durationSeconds),
    drives: count,
  };
}

export function dailyFigures(
  drives: readonly Drive[],
  period: DatePeriod,
  timeZone: string = TIME_ZONE,
): readonly DatedFigures[] {
  return datesOf(period).map((date) => ({
    date,
    ...figuresWithin(drives, dayRange(date, timeZone)),
  }));
}

export function figuresOn(
  days: readonly DatedFigures[],
  date: CalendarDate,
): DriveFigures {
  const found = days.find((day) => calendarDatesEqual(day.date, date));
  return found === undefined
    ? NO_FIGURES
    : {
        distanceMeters: found.distanceMeters,
        durationSeconds: found.durationSeconds,
        drives: found.drives,
      };
}

export function totalOf(days: readonly RoadFigures[]): RoadFigures {
  return days.reduce<RoadFigures>(
    (total, day) => ({
      distanceMeters: total.distanceMeters + day.distanceMeters,
      durationSeconds: total.durationSeconds + day.durationSeconds,
    }),
    { distanceMeters: 0, durationSeconds: 0 },
  );
}
