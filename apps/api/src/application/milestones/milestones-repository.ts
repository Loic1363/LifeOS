import type { UnlockedTier } from "../../domain/milestones/achievements/standing.js";
import type { DailyXp } from "../../domain/milestones/experience.js";
import type { LevelUp } from "../../domain/milestones/level-ups.js";
import type { MilestoneRecords } from "../../domain/milestones/milestone-records.js";
import type { TraitWeek } from "../../domain/milestones/traits/trait-weeks.js";

export interface MilestonesRepository {
  load(): Promise<MilestoneRecords>;
  addDailyXp(days: readonly DailyXp[]): Promise<void>;
  addUnlockedTiers(tiers: readonly UnlockedTier[]): Promise<void>;
  addLevelUps(levelUps: readonly LevelUp[]): Promise<void>;
  addTraitWeeks(weeks: readonly TraitWeek[]): Promise<void>;
  removeAll(): Promise<void>;
}

export const MILESTONES_REPOSITORY = Symbol("MilestonesRepository");
