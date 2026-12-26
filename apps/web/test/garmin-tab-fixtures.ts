import type {
  CalendarDateText,
  GarminActivity,
  GarminDay,
  RunningWeek,
} from "@lifeos/contracts";
import { addDays, isoWeekOf, isoWeekStart } from "../src/data";
import { emptyGarminDay, garminRun } from "./fake-garmin-api";

export const GARMIN_TODAY = "2026-12-26";
export const GARMIN_DAYS = 365;
export const RUNNING_WEEK_COUNT = 52;

export function isRunDay(index: number): boolean {
  return index % 3 === 0;
}

export function filledGarminDay(
  date: CalendarDateText,
  index: number,
): GarminDay {
  const run = isRunDay(index);
  return {
    ...emptyGarminDay(date),
    steps: 6000 + ((index * 937) % 7000),
    restingHeartRate: 50 + (index % 9),
    averageStress: 15 + ((index * 13) % 70),
    bodyBatteryHighest: 60 + ((index * 7) % 41),
    bodyBatteryLowest: 10 + (index % 20),
    running: run
      ? { distanceM: 5000 + (index % 5) * 1000, runs: 1 }
      : { distanceM: 0, runs: 0 },
  };
}

export function filledGarminDays(
  today: CalendarDateText = GARMIN_TODAY,
  length: number = GARMIN_DAYS,
): readonly GarminDay[] {
  return Array.from({ length }, (_, index) =>
    filledGarminDay(addDays(today, index + 1 - length), index),
  );
}

export function emptyGarminDays(
  today: CalendarDateText = GARMIN_TODAY,
  length: number = GARMIN_DAYS,
): readonly GarminDay[] {
  return Array.from({ length }, (_, index) =>
    emptyGarminDay(addDays(today, index + 1 - length)),
  );
}

export function runsOf(days: readonly GarminDay[]): readonly GarminActivity[] {
  return days.flatMap((day, index) =>
    day.running.runs === 0
      ? []
      : [
          garminRun(index + 1, day.date, day.running.distanceM, {
            startUtc: `${day.date}T17:30:00.000Z`,
            paceSecondsPerKm: 300 + (index % 40),
            averageHeartRate: 140 + (index % 15),
          }),
        ],
  );
}

export function runningWeeksOf(
  days: readonly GarminDay[],
  today: CalendarDateText = GARMIN_TODAY,
  count: number = RUNNING_WEEK_COUNT,
): readonly RunningWeek[] {
  const last = isoWeekStart(isoWeekOf(today));
  return Array.from({ length: count }, (_, index) => {
    const from = addDays(last, (index + 1 - count) * 7);
    const to = addDays(from, 6);
    const inWeek = days.filter((day) => day.date >= from && day.date <= to);
    return {
      isoWeek: isoWeekOf(from),
      from,
      to,
      distanceM: inWeek.reduce((sum, day) => sum + day.running.distanceM, 0),
      runs: inWeek.reduce((sum, day) => sum + day.running.runs, 0),
    };
  });
}
