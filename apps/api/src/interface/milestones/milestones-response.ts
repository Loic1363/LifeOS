import {
  type AchievementsResponse,
  type ArtworkManifestResponse,
  type CharacterResponse,
  type CoinsResponse,
  type GainsResponse,
  type PeriodMissions as PeriodMissionsResponse,
  achievementsResponseSchema,
  artworkManifestResponseSchema,
  characterResponseSchema,
  coinsResponseSchema,
  gainsResponseSchema,
} from "@lifeos/contracts";
import type { ArtworkEntry } from "../../application/milestones/artwork-store.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  AchievementStatesWithCoins,
  CharacterWithRewards,
} from "../../application/milestones/get-milestones.js";
import type { CoinHistory } from "../../application/milestones/get-rewards.js";
import type { PendingGains } from "../../domain/milestones/coins/gains.js";
import type { PeriodMissions } from "../../domain/milestones/reward-records.js";
import { API_PREFIX } from "../api-prefix.js";
import { quantityValue } from "../precision/response-precision.js";

export const ARTWORK_FILES_ROUTE = "artwork/files";

export function artworkFileUrl(entry: ArtworkEntry): string {
  return `/${API_PREFIX}/${ARTWORK_FILES_ROUTE}/${entry.path}?v=${encodeURIComponent(entry.version)}`;
}

function toPeriodMissions(period: PeriodMissions): PeriodMissionsResponse {
  return {
    period: period.period,
    periodStart: formatCalendarDate(period.periodStart),
    missions: period.missions.map(({ mission, value, completed, text }) => ({
      id: mission.missionId,
      category: mission.category,
      name: mission.name,
      amount: mission.amount,
      value: quantityValue(value),
      coins: mission.coins,
      completed,
      progress: text,
    })),
    bonus: period.bonus,
  };
}

export function toCharacterResponse(
  character: CharacterWithRewards,
): CharacterResponse {
  const { progress, nextStage } = character;
  return characterResponseSchema.parse({
    date: formatCalendarDate(character.date),
    stage: { stage: progress.stage, name: character.stageName },
    level: progress.level,
    totalXp: progress.totalXp,
    xpIntoLevel: progress.xpIntoLevel,
    levelCostXp: progress.levelCostXp,
    xpToNextLevel: progress.xpToNextLevel,
    pendingXp: character.pendingXp.map((day) => ({
      date: formatCalendarDate(day.date),
      xp: day.xp,
    })),
    nextStage:
      nextStage === null
        ? null
        : {
            stage: nextStage.stage,
            name: nextStage.name,
            level: nextStage.level,
            xpAway: nextStage.xpAway,
          },
    traits: character.traits.map(({ trait, state, sentence }) => ({
      trait,
      state,
      words: sentence.state,
      figure: sentence.figure,
      next: sentence.next,
      notice: sentence.notice,
    })),
    levelUps: character.levelUps.map((levelUp) => ({
      level: levelUp.level,
      newStage: levelUp.newStage,
      date: formatCalendarDate(levelUp.date),
    })),
    latestBadges: character.latestBadges.map((badge) => ({
      achievementId: badge.definition.id,
      title: badge.title,
      category: badge.definition.category,
      family: badge.definition.family,
      tier: badge.tier,
      date: formatCalendarDate(badge.date),
    })),
    badges: character.badges,
    categories: character.categories,
    coins: { balance: character.balance },
    missions: {
      day: toPeriodMissions(character.missions.day),
      week: toPeriodMissions(character.missions.week),
    },
  });
}

export function toAchievementsResponse(
  states: AchievementStatesWithCoins,
): AchievementsResponse {
  return achievementsResponseSchema.parse({
    achievements: states.achievements.map(
      ({ definition, tiers, progress }) => ({
        id: definition.id,
        family: definition.family,
        category: definition.category,
        name: definition.name,
        description: definition.description,
        tiers: tiers.map((tier) => ({
          tier: tier.tier,
          title: tier.title,
          threshold: tier.threshold,
          xp: tier.xp,
          coins: tier.coins,
          unlockedOn:
            tier.unlockedOn === null
              ? null
              : formatCalendarDate(tier.unlockedOn),
        })),
        progress: {
          value: quantityValue(progress.value),
          target: progress.target,
          text: progress.text,
        },
      }),
    ),
    badges: states.badges,
    coins: { fromAchievements: states.coinsFromAchievements },
  });
}

export function toCoinsResponse(history: CoinHistory): CoinsResponse {
  return coinsResponseSchema.parse({
    balance: history.balance,
    entries: history.entries.map((entry) => ({
      id: entry.id,
      date: formatCalendarDate(entry.date),
      amount: entry.amount,
      kind: entry.sourceKind,
      label: entry.label,
    })),
  });
}

export function toGainsResponse(pending: PendingGains): GainsResponse {
  return gainsResponseSchema.parse({
    balance: pending.balance,
    history: pending.history,
    gains: pending.gains.map((gain) => ({
      ...gain,
      date: formatCalendarDate(gain.date),
    })),
  });
}

export function toArtworkManifestResponse(
  entries: readonly ArtworkEntry[],
): ArtworkManifestResponse {
  return artworkManifestResponseSchema.parse({
    files: entries.map((entry) => ({
      path: entry.path,
      url: artworkFileUrl(entry),
    })),
  });
}
