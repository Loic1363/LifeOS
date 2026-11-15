import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import type { Streak } from "../day/streak.js";
import type { GarminActivity, GarminSleep } from "../garmin/garmin-records.js";
import { activityDate } from "../garmin/running-distance.js";
import { isRun } from "../garmin/runs.js";

export const BEST_SLEEP_NIGHTS = 30;
export const RECORDS_EARLIEST_DATE = unsafeCalendarDate(2000, 1, 1);

export interface LongestRunRecord {
  readonly activityId: number;
  readonly date: CalendarDate;
  readonly distanceM: number;
}

export interface BestSleepRecord {
  readonly date: CalendarDate;
  readonly score: number;
}

export interface LongestStreakRecord {
  readonly days: number;
}

export interface Records {
  readonly longestRun: LongestRunRecord | null;
  readonly bestSleep: BestSleepRecord | null;
  readonly longestStreak: LongestStreakRecord | null;
}

export interface NightWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

interface MeasuredRun {
  readonly activity: GarminActivity;
  readonly distanceM: number;
}

function measuredRuns(
  activities: readonly GarminActivity[],
): readonly MeasuredRun[] {
  return activities.flatMap((activity) =>
    isRun(activity.typeKey) &&
    activity.distanceM !== null &&
    activity.distanceM > 0
      ? [{ activity, distanceM: activity.distanceM }]
      : [],
  );
}

function longerOrMoreRecent(best: MeasuredRun, run: MeasuredRun): MeasuredRun {
  if (run.distanceM !== best.distanceM) {
    return run.distanceM > best.distanceM ? run : best;
  }
  return run.activity.startUtc.getTime() >= best.activity.startUtc.getTime()
    ? run
    : best;
}

export function longestRun(
  activities: readonly GarminActivity[],
): LongestRunRecord | null {
  const runs = measuredRuns(activities);
  const [first, ...others] = runs;
  if (first === undefined) {
    return null;
  }
  const best = others.reduce(longerOrMoreRecent, first);
  return {
    activityId: best.activity.activityId,
    date: activityDate(best.activity),
    distanceM: best.distanceM,
  };
}

export function bestSleepWindow(today: CalendarDate): NightWindow {
  return { from: addDays(today, 1 - BEST_SLEEP_NIGHTS), to: today };
}

function betterOrMoreRecent(
  best: BestSleepRecord,
  night: BestSleepRecord,
): BestSleepRecord {
  if (night.score !== best.score) {
    return night.score > best.score ? night : best;
  }
  return compareCalendarDates(night.date, best.date) >= 0 ? night : best;
}

export function bestSleep(
  sleeps: readonly GarminSleep[],
  today: CalendarDate,
): BestSleepRecord | null {
  const window = bestSleepWindow(today);
  const nights = sleeps.flatMap((sleep) =>
    sleep.score !== null &&
    compareCalendarDates(sleep.date, window.from) >= 0 &&
    compareCalendarDates(sleep.date, window.to) <= 0
      ? [{ date: sleep.date, score: sleep.score }]
      : [],
  );
  const [first, ...others] = nights;
  return first === undefined ? null : others.reduce(betterOrMoreRecent, first);
}

export function longestStreak(streak: Streak): LongestStreakRecord | null {
  return streak.longest > 0 ? { days: streak.longest } : null;
}
