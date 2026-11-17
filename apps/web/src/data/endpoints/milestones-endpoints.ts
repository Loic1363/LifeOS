import {
  achievementsResponseSchema,
  artworkManifestResponseSchema,
  characterResponseSchema,
  type AchievementsResponse,
  type ArtworkManifestResponse,
  type CharacterResponse,
} from "@lifeos/contracts";
import { requestJson } from "../http/request";

export function fetchCharacter(): Promise<CharacterResponse> {
  return requestJson(characterResponseSchema, "/milestones/character");
}

export function fetchAchievements(): Promise<AchievementsResponse> {
  return requestJson(achievementsResponseSchema, "/milestones/achievements");
}

export function fetchArtworkManifest(): Promise<ArtworkManifestResponse> {
  return requestJson(artworkManifestResponseSchema, "/artwork");
}
