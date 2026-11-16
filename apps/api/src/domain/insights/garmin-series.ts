import { isoWeekStart, type IsoWeek } from "../calendar/iso-week.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../garmin/garmin-records.js";
import { runningWeeks } from "../garmin/running-weeks.js";
import {
  SLEEP_CAP_SECONDS,
  SLEEP_MAXIMUM_SECONDS,
  SLEEP_MINIMUM_SECONDS,
} from "./insight-thresholds.js";
import { type DatedValue, fromFirstActivePeriod } from "./metric-series.js";

function presentValues<Item extends { readonly date: DatedValue["date"] }>(
  items: readonly Item[],
  valueOf: (item: Item) => number | null,
): readonly DatedValue[] {
  return items.flatMap((item) => {
    const value = valueOf(item);
    return value === null ? [] : [{ date: item.date, value }];
  });
}

export function isPlausibleNight(sleep: GarminSleep): boolean {
  return (
    sleep.totalSeconds !== null &&
    sleep.totalSeconds >= SLEEP_MINIMUM_SECONDS &&
    sleep.totalSeconds <= SLEEP_MAXIMUM_SECONDS
  );
}

export function sleepScoreValues(
  sleeps: readonly GarminSleep[],
): readonly DatedValue[] {
  return presentValues(sleeps, (sleep) => sleep.score);
}

export function sleepDurationValues(
  sleeps: readonly GarminSleep[],
): readonly DatedValue[] {
  return sleeps.filter(isPlausibleNight).flatMap((sleep) =>
    sleep.totalSeconds === null
      ? []
      : [
          {
            date: sleep.date,
            value: Math.min(sleep.totalSeconds, SLEEP_CAP_SECONDS),
            shown: sleep.totalSeconds,
          },
        ],
  );
}

export function deepSleepValues(
  sleeps: readonly GarminSleep[],
): readonly DatedValue[] {
  return presentValues(
    sleeps.filter(isPlausibleNight),
    (sleep) => sleep.deepSeconds,
  );
}

export function stepsValues(
  summaries: readonly GarminDailySummary[],
): readonly DatedValue[] {
  return presentValues(summaries, (summary) => summary.steps);
}

export function restingHeartRateValues(
  summaries: readonly GarminDailySummary[],
): readonly DatedValue[] {
  return presentValues(summaries, (summary) => summary.restingHeartRate);
}

export function stressValues(
  summaries: readonly GarminDailySummary[],
): readonly DatedValue[] {
  return presentValues(summaries, (summary) => summary.averageStress);
}

export function bodyBatteryValues(
  summaries: readonly GarminDailySummary[],
): readonly DatedValue[] {
  return presentValues(summaries, (summary) => summary.bodyBatteryHighest);
}

export function runningDistanceValues(
  weeks: readonly IsoWeek[],
  activities: readonly GarminActivity[],
): readonly DatedValue[] {
  return fromFirstActivePeriod(
    runningWeeks(weeks, activities, null).map((week) => ({
      date: isoWeekStart(week.week),
      value: week.distanceM,
    })),
  );
}
