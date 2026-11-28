import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  ACHIEVEMENT_CATEGORIES,
  type AchievementCategory,
  type AchievementDefinition,
  type AchievementFamily,
} from "./achievements/achievement.js";
import {
  type AchievementProgress,
  type UnlockedTier,
  badgeTitle,
  progressOf,
  standingOf,
} from "./achievements/standing.js";
import { TIER_COINS } from "./coins/tier-coins.js";
import {
  type AchievementTier,
  type DailyXp,
  TIER_XP,
  pendingDays,
  tierRank,
} from "./experience.js";
import type { LevelUp } from "./level-ups.js";
import {
  type LevelProgress,
  type NextStage,
  levelProgress,
  nextStageAfter,
  stageName,
} from "./levels.js";
import {
  type LifeHistory,
  achievementHistoryOf,
  firstCountedDay,
  scoreSourcesOf,
} from "./life-history.js";
import {
  type MilestoneRecords,
  dailyXpOn,
  lastFrozenDay,
  totalXpIn,
} from "./milestone-records.js";
import {
  NO_DATA,
  TRAITS,
  TRAIT_STATE_WITHOUT_HISTORY,
  type TraitKey,
} from "./traits/trait.js";
import { latestStates } from "./traits/trait-weeks.js";
import { type TraitSentence, traitSentence } from "./traits/trait-wording.js";

export const LEVEL_UPS_SHOWN = 5;
export const BADGES_SHOWN = 6;

export interface CharacterTrait {
  readonly trait: TraitKey;
  readonly state: number;
  readonly sentence: TraitSentence;
}

export interface UnlockedBadge {
  readonly definition: AchievementDefinition;
  readonly title: string;
  readonly tier: AchievementTier;
  readonly date: CalendarDate;
}

export interface CategoryBadges {
  readonly category: AchievementCategory;
  readonly family: AchievementFamily | null;
  readonly highestTier: AchievementTier | null;
  readonly unlocked: number;
  readonly total: number;
}

export interface BadgeCount {
  readonly unlocked: number;
  readonly total: number;
}

export interface NamedNextStage extends NextStage {
  readonly name: string;
}

export interface Character {
  readonly date: CalendarDate;
  readonly progress: LevelProgress;
  readonly stageName: string;
  readonly pendingXp: readonly DailyXp[];
  readonly nextStage: NamedNextStage | null;
  readonly traits: readonly CharacterTrait[];
  readonly levelUps: readonly LevelUp[];
  readonly latestBadges: readonly UnlockedBadge[];
  readonly badges: BadgeCount;
  readonly categories: readonly CategoryBadges[];
}

export interface TierState {
  readonly tier: AchievementTier;
  readonly title: string;
  readonly threshold: number;
  readonly xp: number;
  readonly coins: number;
  readonly unlockedOn: CalendarDate | null;
}

export interface AchievementState {
  readonly definition: AchievementDefinition;
  readonly tiers: readonly TierState[];
  readonly progress: AchievementProgress;
}

export interface AchievementStates {
  readonly achievements: readonly AchievementState[];
  readonly badges: BadgeCount;
}

function shownBadges(
  unlocked: readonly UnlockedTier[],
  catalogue: readonly AchievementDefinition[],
): readonly UnlockedBadge[] {
  return unlocked.flatMap((tier) => {
    const definition = catalogue.find(
      (candidate) => candidate.id === tier.achievementId,
    );
    return definition?.tiers.some((known) => known.tier === tier.tier) === true
      ? [
          {
            definition,
            title: badgeTitle(definition, tier.tier),
            tier: tier.tier,
            date: tier.unlockedOn,
          },
        ]
      : [];
  });
}

function latestFirst(
  badges: readonly UnlockedBadge[],
): readonly UnlockedBadge[] {
  return [...badges].sort(
    (left, right) =>
      compareCalendarDates(right.date, left.date) ||
      tierRank(right.tier) - tierRank(left.tier) ||
      left.definition.id.localeCompare(right.definition.id),
  );
}

function badgeCountOf(
  badges: readonly UnlockedBadge[],
  catalogue: readonly AchievementDefinition[],
): BadgeCount {
  return {
    unlocked: badges.length,
    total: catalogue.reduce(
      (total, definition) => total + definition.tiers.length,
      0,
    ),
  };
}

function categoryBadges(
  category: AchievementCategory,
  badges: readonly UnlockedBadge[],
  catalogue: readonly AchievementDefinition[],
): CategoryBadges {
  const definitions = catalogue.filter(
    (definition) => definition.category === category,
  );
  const unlocked = badges.filter(
    (badge) => badge.definition.category === category,
  );
  const highest = unlocked.reduce<UnlockedBadge | null>(
    (best, badge) =>
      best === null || tierRank(badge.tier) > tierRank(best.tier)
        ? badge
        : best,
    null,
  );
  return {
    category,
    family: highest?.definition.family ?? definitions[0]?.family ?? null,
    highestTier: highest?.tier ?? null,
    ...badgeCountOf(unlocked, definitions),
  };
}

function traitsOf(records: MilestoneRecords): readonly CharacterTrait[] {
  const latest = latestStates(records.traitWeeks);
  return TRAITS.map((trait) => {
    const week = latest.find((candidate) => candidate.trait === trait);
    const state = week?.state ?? TRAIT_STATE_WITHOUT_HISTORY[trait];
    return {
      trait,
      state,
      sentence: traitSentence(trait, state, week?.reading ?? NO_DATA),
    };
  });
}

function latestLevelUps(levelUps: readonly LevelUp[]): readonly LevelUp[] {
  return [...levelUps]
    .sort((left, right) => right.level - left.level)
    .slice(0, LEVEL_UPS_SHOWN);
}

export function characterOf(
  records: MilestoneRecords,
  history: LifeHistory,
  catalogue: readonly AchievementDefinition[],
  today: CalendarDate,
): Character {
  const totalXp = totalXpIn(records);
  const progress = levelProgress(totalXp);
  const nextStage = nextStageAfter(totalXp);
  const scoreSources = scoreSourcesOf(history);
  const badges = latestFirst(shownBadges(records.unlockedTiers, catalogue));
  return {
    date: today,
    progress,
    stageName: stageName(progress.stage),
    pendingXp: pendingDays(
      lastFrozenDay(records),
      firstCountedDay(history),
      today,
    ).map((date) => dailyXpOn(scoreSources, date)),
    nextStage:
      nextStage === null
        ? null
        : { ...nextStage, name: stageName(nextStage.stage) },
    traits: traitsOf(records),
    levelUps: latestLevelUps(records.levelUps),
    latestBadges: badges.slice(0, BADGES_SHOWN),
    badges: badgeCountOf(badges, catalogue),
    categories: ACHIEVEMENT_CATEGORIES.map((category) =>
      categoryBadges(category, badges, catalogue),
    ),
  };
}

export function achievementStatesOf(
  records: MilestoneRecords,
  history: LifeHistory,
  catalogue: readonly AchievementDefinition[],
  today: CalendarDate,
): AchievementStates {
  const achievementHistory = achievementHistoryOf(
    history,
    records.dailyXp,
    today,
  );
  const achievements = catalogue.map((definition) => {
    const unlocked = records.unlockedTiers.filter(
      (tier) => tier.achievementId === definition.id,
    );
    return {
      definition,
      tiers: definition.tiers.map(({ tier, threshold }) => ({
        tier,
        title: badgeTitle(definition, tier),
        threshold,
        xp: TIER_XP[tier],
        coins: TIER_COINS[tier],
        unlockedOn:
          unlocked.find((candidate) => candidate.tier === tier)?.unlockedOn ??
          null,
      })),
      progress: progressOf(
        standingOf(definition, achievementHistory),
        unlocked.map((tier) => tier.tier),
      ),
    };
  });
  return {
    achievements,
    badges: badgeCountOf(
      shownBadges(records.unlockedTiers, catalogue),
      catalogue,
    ),
  };
}
