import {
  achievementsResponseSchema,
  artworkManifestResponseSchema,
  characterResponseSchema,
  coinsResponseSchema,
  gainsResponseSchema,
  type AchievementsResponse,
  type ArtworkManifestResponse,
  type CharacterResponse,
  type CoinsResponse,
  type GainsResponse,
  type GainsShownRequest,
} from "@lifeos/contracts";
import { jsonBody, requestJson, requestNothing } from "../http/request";

export function fetchCharacter(): Promise<CharacterResponse> {
  return requestJson(characterResponseSchema, "/milestones/character");
}

export function fetchAchievements(): Promise<AchievementsResponse> {
  return requestJson(achievementsResponseSchema, "/milestones/achievements");
}

export function fetchCoins(): Promise<CoinsResponse> {
  return requestJson(coinsResponseSchema, "/milestones/coins");
}

export function fetchGains(): Promise<GainsResponse> {
  return requestJson(gainsResponseSchema, "/milestones/gains");
}

export function postGainsShown(shown: GainsShownRequest): Promise<void> {
  return requestNothing("/milestones/gains/shown", jsonBody("POST", shown));
}

export function fetchArtworkManifest(): Promise<ArtworkManifestResponse> {
  return requestJson(artworkManifestResponseSchema, "/artwork");
}
