import type { PlanHeadlineCode } from "../weight/plan-headline.js";

export const SCORE_WINDOW_DAYS = 30;
export const SCORE_CHANGE_DAYS = 30;
export const SCORE_HISTORY_MAX_WEEKS = 104;
export const SCORE_MAXIMUM = 1000;

export const SCORE_PILLARS = ["health", "learning", "social"] as const;

export type ScorePillarKey = (typeof SCORE_PILLARS)[number];

export const SCORE_PILLAR_STATES = ["tracked", "not_tracked"] as const;

export type ScorePillarState = (typeof SCORE_PILLAR_STATES)[number];

export const SCORE_CRITERIA = [
  "sleep",
  "alcohol",
  "running",
  "weight",
  "gym",
  "homeUpkeep",
  "englishEpisodes",
  "reading",
  "vocabulary",
  "outings",
] as const;

export type ScoreCriterionKey = (typeof SCORE_CRITERIA)[number];

export const SCORE_PILLAR_MAXIMUM: Readonly<Record<ScorePillarKey, number>> = {
  health: 400,
  learning: 300,
  social: 300,
};

export const SCORE_PILLAR_CRITERIA: Readonly<
  Record<ScorePillarKey, readonly ScoreCriterionKey[]>
> = {
  health: ["sleep", "alcohol", "running", "weight", "gym", "homeUpkeep"],
  learning: ["englishEpisodes", "reading", "vocabulary"],
  social: ["outings"],
};

export const SCORE_CRITERION_MAXIMUM: Readonly<
  Record<ScoreCriterionKey, number>
> = {
  sleep: 70,
  alcohol: 70,
  running: 65,
  weight: 65,
  gym: 65,
  homeUpkeep: 65,
  englishEpisodes: 120,
  reading: 120,
  vocabulary: 60,
  outings: 300,
};

export const SLEEP_SCORE_FULL = 100;
export const ALCOHOL_FREE_DAYS_POINTS = 35;
export const ALCOHOL_LIMIT_WEEKS_POINTS = 21;
export const ALCOHOL_FEWER_WEEKS_POINTS = 14;
export const RUNNING_KM_WITHOUT_GOAL = 40;

export const WEIGHT_HEADLINE_POINTS: Readonly<
  Record<PlanHeadlineCode, number>
> = {
  on_track: 65,
  faster_than_planned: 52,
  catching_up: 45.5,
  slowing_down: 32.5,
  behind_plan: 19.5,
  not_enough_data: 0,
};

export const WEIGHT_POINTS_WITHOUT_HEADLINE = 0;

export function cappedPoints(points: number, maximum: number): number {
  if (Number.isNaN(points)) {
    return 0;
  }
  return Math.min(maximum, Math.max(0, points));
}

export function cappedShare(value: number, full: number): number {
  if (full <= 0) {
    return 1;
  }
  return Math.min(1, Math.max(0, value / full));
}
