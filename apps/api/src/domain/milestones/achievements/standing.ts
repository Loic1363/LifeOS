import type { CalendarDate } from "../../calendar/calendar-date.js";
import { type AchievementTier, TIER_XP } from "../experience.js";
import type { AchievementDefinition, TierThreshold } from "./achievement.js";
import { FAMILY_RULES } from "./family-rules.js";
import type { Unit } from "./family-rule.js";
import type { AchievementHistory } from "./history.js";
import { bestValue, firstReached } from "./series.js";

export interface ReachedTier extends TierThreshold {
  readonly reachedOn: CalendarDate | null;
}

export interface AchievementStanding {
  readonly definition: AchievementDefinition;
  readonly value: number;
  readonly tiers: readonly ReachedTier[];
}

export interface UnlockedTier {
  readonly achievementId: string;
  readonly tier: AchievementTier;
  readonly unlockedOn: CalendarDate;
  readonly xp: number;
}

export interface AchievementProgress {
  readonly value: number;
  readonly target: number | null;
  readonly text: string;
}

const NUMBER_LOCALE = "en-US";

export function standingOf(
  definition: AchievementDefinition,
  history: AchievementHistory,
): AchievementStanding {
  const series = FAMILY_RULES[definition.family].series(
    history,
    definition.parameters,
  );
  return {
    definition,
    value: bestValue(series),
    tiers: definition.tiers.map((tier) => ({
      ...tier,
      reachedOn: firstReached(series, tier.threshold),
    })),
  };
}

export function newlyUnlocked(
  standing: AchievementStanding,
  stored: readonly UnlockedTier[],
): readonly UnlockedTier[] {
  const { id } = standing.definition;
  return standing.tiers.flatMap(({ tier, reachedOn }) =>
    reachedOn === null ||
    stored.some(
      (unlocked) => unlocked.achievementId === id && unlocked.tier === tier,
    )
      ? []
      : [{ achievementId: id, tier, unlockedOn: reachedOn, xp: TIER_XP[tier] }],
  );
}

export function unitOf(definition: AchievementDefinition): Unit {
  return FAMILY_RULES[definition.family].unit(definition.parameters);
}

function flooredTo(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  return Math.floor(value * scale + Number.EPSILON * scale) / scale;
}

function numberText(value: number, unit: Unit): string {
  return value.toLocaleString(NUMBER_LOCALE, {
    maximumFractionDigits: unit.decimals,
  });
}

export function amountText(value: number, unit: Unit): string {
  return `${numberText(value, unit)} ${value === 1 ? unit.singular : unit.plural}`;
}

export function progressOf(
  standing: AchievementStanding,
  unlocked: readonly AchievementTier[],
): AchievementProgress {
  const unit = unitOf(standing.definition);
  const value = flooredTo(standing.value, unit.decimals);
  const next = standing.tiers.find(({ tier }) => !unlocked.includes(tier));
  return next === undefined
    ? { value, target: null, text: amountText(value, unit) }
    : {
        value,
        target: next.threshold,
        text: `${numberText(value, unit)} of ${amountText(next.threshold, unit)}`,
      };
}

export function badgeTitle(
  definition: AchievementDefinition,
  tier: AchievementTier,
): string {
  const threshold = definition.tiers.find(
    (candidate) => candidate.tier === tier,
  )?.threshold;
  return definition.tiers.length === 1 || threshold === undefined
    ? definition.name
    : `${definition.name}, ${amountText(threshold, unitOf(definition))}`;
}
