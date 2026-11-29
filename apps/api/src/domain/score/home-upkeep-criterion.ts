import type { SettledOccurrence } from "../plans/occurrence.js";
import { SCORE_CRITERION_MAXIMUM } from "./score-rules.js";
import { type ScoreWindow, isWithin } from "./score-window.js";

export const DECLINED_SHARE_OF_A_MISS = 0.5;

export interface HomeUpkeepCriterion {
  readonly key: "homeUpkeep";
  readonly points: number;
  readonly maximum: number;
  readonly inputs: {
    readonly done: number;
    readonly declined: number;
    readonly missed: number;
    readonly tracked: boolean;
  };
}

export function homeUpkeepCriterion(
  homeOccurrences: readonly SettledOccurrence[],
  window: ScoreWindow,
): HomeUpkeepCriterion {
  const maximum = SCORE_CRITERION_MAXIMUM.homeUpkeep;
  const settled = homeOccurrences.filter((occurrence) =>
    isWithin(occurrence.settledOn, window),
  );
  const counted = (state: SettledOccurrence["state"]): number =>
    settled.filter((occurrence) => occurrence.state === state).length;
  const done = counted("done");
  const declined = counted("declined");
  const missed = counted("missed");
  const tracked = settled.length > 0;
  return {
    key: "homeUpkeep",
    points: tracked
      ? maximum *
        (1 - (missed + DECLINED_SHARE_OF_A_MISS * declined) / settled.length)
      : 0,
    maximum,
    inputs: { done, declined, missed, tracked },
  };
}
