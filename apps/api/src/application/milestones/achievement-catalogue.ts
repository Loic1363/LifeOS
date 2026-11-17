import type { AchievementDefinition } from "../../domain/milestones/achievements/achievement.js";

export type AchievementCatalogue = readonly AchievementDefinition[];

export const ACHIEVEMENT_CATALOGUE = Symbol("AchievementCatalogue");
