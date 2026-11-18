import type { AchievementDefinition } from "../achievements/achievement.js";
import { type UnlockedTier, badgeTitle } from "../achievements/standing.js";
import { ACHIEVEMENT_TIERS, type AchievementTier } from "../experience.js";
import type { CoinEntry } from "./coin-ledger.js";

export const TIER_COINS: Readonly<Record<AchievementTier, number>> = {
  bronze: 10,
  silver: 25,
  gold: 50,
  platinum: 100,
  diamond: 250,
};

export interface TierSource {
  readonly achievementId: string;
  readonly tier: AchievementTier;
}

const SOURCE_SEPARATOR = ":";

export function tierSourceId({ achievementId, tier }: TierSource): string {
  return `${achievementId}${SOURCE_SEPARATOR}${tier}`;
}

export function tierSourceOf(sourceId: string): TierSource | null {
  const cut = sourceId.lastIndexOf(SOURCE_SEPARATOR);
  const tier = ACHIEVEMENT_TIERS.find(
    (candidate) => candidate === sourceId.slice(cut + 1),
  );
  return cut <= 0 || tier === undefined
    ? null
    : { achievementId: sourceId.slice(0, cut), tier };
}

function tierLabel(
  unlocked: UnlockedTier,
  catalogue: readonly AchievementDefinition[],
): string {
  const definition = catalogue.find(
    (candidate) => candidate.id === unlocked.achievementId,
  );
  return definition === undefined
    ? unlocked.achievementId
    : badgeTitle(definition, unlocked.tier);
}

export function tierCoinEntries(
  unlocked: readonly UnlockedTier[],
  catalogue: readonly AchievementDefinition[],
  fromHistory: boolean,
): readonly CoinEntry[] {
  return unlocked.map((tier) => ({
    date: tier.unlockedOn,
    amount: TIER_COINS[tier.tier],
    sourceKind: "achievement-tier",
    sourceId: tierSourceId(tier),
    label: tierLabel(tier, catalogue),
    fromHistory,
  }));
}
