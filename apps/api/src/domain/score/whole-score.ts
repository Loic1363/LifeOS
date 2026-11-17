import { roundTo } from "../numbers/rounding.js";
import type { EvolutionScore } from "./evolution-score.js";

export const SCORE_POINT_NOISE_DECIMALS = 6;

export function wholePoints(points: number): number {
  return Math.round(roundTo(points, SCORE_POINT_NOISE_DECIMALS));
}

export function wholeTotal(score: EvolutionScore): number {
  return score.pillars.reduce(
    (total, pillar) =>
      total +
      pillar.criteria.reduce(
        (points, criterion) => points + wholePoints(criterion.points),
        0,
      ),
    0,
  );
}
