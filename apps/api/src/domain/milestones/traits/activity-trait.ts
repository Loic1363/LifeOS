import type { CalendarDate } from "../../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../../calendar/iso-week.js";
import type {
  GarminActivity,
  GarminDailySummary,
} from "../../garmin/garmin-records.js";
import { activityDate, runningTotal } from "../../garmin/running-distance.js";
import {
  RUNNING_KM_WITHOUT_GOAL,
  SCORE_WINDOW_DAYS,
} from "../../score/score-rules.js";
import { NO_DATA, type TraitReading, measured } from "./trait.js";
import { isInside, perWeek, windowOfWeeks } from "./trait-window.js";

export const ACTIVITY_WINDOW_WEEKS = 4;
export const ACTIVITY_NORMAL_FROM_SHARE = 0.25;
export const ACTIVITY_BRISK_FROM_SHARE = 0.75;

const METRES_PER_KILOMETRE = 1000;

export function weeklyRunningTargetKm(weeklyGoalKm: number | null): number {
  return (
    weeklyGoalKm ??
    (RUNNING_KM_WITHOUT_GOAL * DAYS_PER_WEEK) / SCORE_WINDOW_DAYS
  );
}

export function activityReading(
  summaries: readonly GarminDailySummary[],
  activities: readonly GarminActivity[],
  weeklyGoalKm: number | null,
  weekEnd: CalendarDate,
): TraitReading {
  const window = windowOfWeeks(weekEnd, ACTIVITY_WINDOW_WEEKS);
  const synced =
    summaries.some((summary) => isInside(summary.date, window)) ||
    activities.some((activity) => isInside(activityDate(activity), window));
  if (!synced) {
    return NO_DATA;
  }
  const distanceKm =
    runningTotal(activities, window.from, window.to).distanceM /
    METRES_PER_KILOMETRE;
  const targetKm = weeklyRunningTargetKm(weeklyGoalKm);
  return measured(
    perWeek(distanceKm, window),
    targetKm * ACTIVITY_NORMAL_FROM_SHARE,
    targetKm * ACTIVITY_BRISK_FROM_SHARE,
  );
}
