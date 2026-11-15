import type { GarminSleep } from "../garmin/garmin-records.js";
import {
  SCORE_CRITERION_MAXIMUM,
  SLEEP_SCORE_FULL,
  cappedShare,
} from "./score-rules.js";
import { type ScoreWindow, isWithin } from "./score-window.js";

export interface SleepCriterion {
  readonly key: "sleep";
  readonly points: number;
  readonly maximum: number;
  readonly inputs: {
    readonly nights: number;
    readonly averageScore: number | null;
  };
}

function scoresWithin(
  sleeps: readonly GarminSleep[],
  window: ScoreWindow,
): readonly number[] {
  return sleeps.flatMap((sleep) =>
    sleep.score !== null && isWithin(sleep.date, window) ? [sleep.score] : [],
  );
}

export function sleepCriterion(
  sleeps: readonly GarminSleep[],
  window: ScoreWindow,
): SleepCriterion {
  const maximum = SCORE_CRITERION_MAXIMUM.sleep;
  const scores = scoresWithin(sleeps, window);
  if (scores.length === 0) {
    return {
      key: "sleep",
      points: 0,
      maximum,
      inputs: { nights: 0, averageScore: null },
    };
  }
  const averageScore =
    scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return {
    key: "sleep",
    points: maximum * cappedShare(averageScore, SLEEP_SCORE_FULL),
    maximum,
    inputs: { nights: scores.length, averageScore },
  };
}
