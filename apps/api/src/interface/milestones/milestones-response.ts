import {
  type AchievementsResponse,
  type ArtworkManifestResponse,
  type CharacterResponse,
  achievementsResponseSchema,
  artworkManifestResponseSchema,
  characterResponseSchema,
} from "@lifeos/contracts";
import type { ArtworkEntry } from "../../application/milestones/artwork-store.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  AchievementStates,
  Character,
} from "../../domain/milestones/character.js";
import { API_PREFIX } from "../api-prefix.js";
import { quantityValue } from "../precision/response-precision.js";

export const ARTWORK_FILES_ROUTE = "artwork/files";

export function artworkFileUrl(entry: ArtworkEntry): string {
  return `/${API_PREFIX}/${ARTWORK_FILES_ROUTE}/${entry.path}?v=${encodeURIComponent(entry.version)}`;
}

export function toCharacterResponse(character: Character): CharacterResponse {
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
  });
}

export function toAchievementsResponse(
  states: AchievementStates,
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
          threshold: tier.threshold,
          xp: tier.xp,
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
