import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import type { GarminActivity } from "../garmin/garmin-records.js";
import { runningTotal } from "../garmin/running-distance.js";
import {
  RUNNING_KM_WITHOUT_GOAL,
  SCORE_CRITERION_MAXIMUM,
  SCORE_WINDOW_DAYS,
  cappedShare,
} from "./score-rules.js";
import type { ScoreWindow } from "./score-window.js";

const METRES_PER_KILOMETRE = 1000;

export interface RunningCriterion {
  readonly key: "running";
  readonly points: number;
  readonly maximum: number;
  readonly inputs: {
    readonly distanceKm: number;
    readonly runs: number;
    readonly weeklyGoalKm: number | null;
    readonly targetKm: number;
  };
}

export function runningTargetKm(weeklyGoalKm: number | null): number {
  return weeklyGoalKm === null
    ? RUNNING_KM_WITHOUT_GOAL
    : (weeklyGoalKm * SCORE_WINDOW_DAYS) / DAYS_PER_WEEK;
}

export function runningCriterion(
  activities: readonly GarminActivity[],
  window: ScoreWindow,
  weeklyGoalKm: number | null,
): RunningCriterion {
  const maximum = SCORE_CRITERION_MAXIMUM.running;
  const total = runningTotal(activities, window.from, window.to);
  const distanceKm = total.distanceM / METRES_PER_KILOMETRE;
  const targetKm = runningTargetKm(weeklyGoalKm);
  return {
    key: "running",
    points: maximum * cappedShare(distanceKm, targetKm),
    maximum,
    inputs: { distanceKm, runs: total.runs, weeklyGoalKm, targetKm },
  };
}
