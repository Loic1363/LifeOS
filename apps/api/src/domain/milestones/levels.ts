export const LEVEL_COST_STEP_XP = 250;
export const FIRST_LEVEL = 1;

export const STAGE_FIRST_LEVELS = [1, 4, 8, 12, 16, 20, 25] as const;
export const STAGE_COUNT = STAGE_FIRST_LEVELS.length;

export const STAGE_NAMES = [
  "on all fours",
  "knuckle-walking",
  "upright with a stick",
  "gathering fruit",
  "first clothes and a tool",
  "a shirt and a bag",
  "at a desk with a computer",
] as const;

export interface LevelProgress {
  readonly level: number;
  readonly stage: number;
  readonly totalXp: number;
  readonly xpIntoLevel: number;
  readonly levelCostXp: number;
  readonly xpToNextLevel: number;
}

export interface NextStage {
  readonly stage: number;
  readonly level: number;
  readonly xpAway: number;
}

export function levelCostXp(level: number): number {
  return LEVEL_COST_STEP_XP * level;
}

export function totalXpToReach(level: number): number {
  return (LEVEL_COST_STEP_XP / 2) * level * (level - 1);
}

export function levelAt(totalXp: number): number {
  let level = FIRST_LEVEL;
  while (totalXpToReach(level + 1) <= totalXp) {
    level += 1;
  }
  return level;
}

export function stageAt(level: number): number {
  return STAGE_FIRST_LEVELS.filter((first) => first <= level).length;
}

export function stageName(stage: number): string {
  return STAGE_NAMES[stage - 1] ?? "";
}

export function levelProgress(totalXp: number): LevelProgress {
  const level = levelAt(totalXp);
  const xpIntoLevel = totalXp - totalXpToReach(level);
  const cost = levelCostXp(level);
  return {
    level,
    stage: stageAt(level),
    totalXp,
    xpIntoLevel,
    levelCostXp: cost,
    xpToNextLevel: cost - xpIntoLevel,
  };
}

export function nextStageAfter(totalXp: number): NextStage | null {
  const stage = stageAt(levelAt(totalXp));
  const level = STAGE_FIRST_LEVELS[stage];
  return level === undefined
    ? null
    : { stage: stage + 1, level, xpAway: totalXpToReach(level) - totalXp };
}
