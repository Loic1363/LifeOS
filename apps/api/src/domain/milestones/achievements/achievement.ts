import type { AchievementTier } from "../experience.js";
import type { Parameters } from "./parameters.js";

export const ACHIEVEMENT_CATEGORIES = [
  "running",
  "sleep",
  "weight",
  "gym",
  "learning",
  "social",
  "drinks",
  "logging",
  "plans",
] as const;

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export const ACHIEVEMENT_FAMILIES = [
  "running-distance",
  "longest-run",
  "runs",
  "running-best-period",
  "running-climb",
  "nights",
  "nights-in-a-row",
  "best-sleep-score",
  "deep-sleep",
  "kilograms-lost",
  "weigh-ins",
  "weigh-ins-in-a-row",
  "gym-sessions",
  "load-lifted",
  "repetitions",
  "best-set",
  "episodes",
  "pages-read",
  "words-learned",
  "books-finished",
  "words-from-one-source",
  "seasons-watched",
  "learning-days-in-a-row",
  "outings",
  "people-seen",
  "outings-in-a-period",
  "outings-with-one-person",
  "alcohol-free-days",
  "alcohol-free-days-in-a-row",
  "alcohol-free-periods",
  "water-days",
  "days-logged",
  "days-logged-in-a-row",
  "best-evolution-score",
  "weeks-at-target",
  "weeks-at-target-in-a-row",
  "plan-occurrences-done",
  "plan-occurrences-in-a-row",
  "plan-goals-reached",
] as const;

export type AchievementFamily = (typeof ACHIEVEMENT_FAMILIES)[number];

export const SINGLE_TIER_DEFAULT: AchievementTier = "gold";

export interface TierThreshold {
  readonly tier: AchievementTier;
  readonly threshold: number;
}

export interface AchievementDefinition {
  readonly id: string;
  readonly family: AchievementFamily;
  readonly category: AchievementCategory;
  readonly name: string;
  readonly description: string;
  readonly tiers: readonly TierThreshold[];
  readonly parameters: Parameters;
}

export function isSingleTier(definition: AchievementDefinition): boolean {
  return definition.tiers.length === 1;
}
