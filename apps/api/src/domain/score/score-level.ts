import { SCORE_MAXIMUM } from "./score-rules.js";

export const LEVEL_POINTS = 100;
export const HIGHEST_LEVEL = SCORE_MAXIMUM / LEVEL_POINTS;

export interface NextLevel {
  readonly level: number;
  readonly points: number;
}

export interface ScoreLevel {
  readonly current: number;
  readonly earlier: number;
  readonly next: NextLevel | null;
}

export function levelOf(points: number): number {
  return Math.min(
    HIGHEST_LEVEL,
    Math.max(0, Math.floor(points / LEVEL_POINTS)),
  );
}

export function nextLevelOf(points: number): NextLevel | null {
  const level = levelOf(points);
  if (level === HIGHEST_LEVEL) {
    return null;
  }
  const next = level + 1;
  return { level: next, points: next * LEVEL_POINTS - Math.max(0, points) };
}

export function scoreLevel(points: number, earlierPoints: number): ScoreLevel {
  return {
    current: levelOf(points),
    earlier: levelOf(earlierPoints),
    next: nextLevelOf(points),
  };
}
