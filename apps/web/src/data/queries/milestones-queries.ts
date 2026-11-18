import type {
  AchievementsResponse,
  ArtworkManifestResponse,
  CharacterResponse,
  CoinsResponse,
  GainsResponse,
  GainsShownRequest,
} from "@lifeos/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  fetchAchievements,
  fetchArtworkManifest,
  fetchCharacter,
  fetchCoins,
  fetchGains,
  postGainsShown,
} from "../endpoints/milestones-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export type ArtworkFiles = ReadonlyMap<string, string>;

const NO_ARTWORK_FILES: ArtworkFiles = new Map();

export function artworkFilesOf(
  manifest: ArtworkManifestResponse | undefined,
): ArtworkFiles {
  return manifest === undefined || manifest.files.length === 0
    ? NO_ARTWORK_FILES
    : new Map(manifest.files.map((file) => [file.path, file.url]));
}

export function useCharacter(): ServerState<CharacterResponse> {
  return useQuery({
    queryKey: queryKeys.character,
    queryFn: fetchCharacter,
  });
}

export function useAchievements(): ServerState<AchievementsResponse> {
  return useQuery({
    queryKey: queryKeys.achievements,
    queryFn: fetchAchievements,
  });
}

export function useCoins(): ServerState<CoinsResponse> {
  return useQuery({
    queryKey: queryKeys.coins,
    queryFn: fetchCoins,
  });
}

export function useGains(): ServerState<GainsResponse> {
  return useQuery({
    queryKey: queryKeys.gains,
    queryFn: fetchGains,
  });
}

export type ReloadGains = () => Promise<void>;

export function useReloadGains(): ReloadGains {
  const client = useQueryClient();
  return useCallback(
    () => client.invalidateQueries({ queryKey: queryKeys.gains }),
    [client],
  );
}

export function withoutShown(
  gains: GainsResponse,
  shown: GainsShownRequest,
): GainsResponse {
  return {
    ...gains,
    history: shown.history ? null : gains.history,
    gains: gains.gains.filter((gain) => !shown.ids.includes(gain.id)),
  };
}

export type MarkGainsShown = (shown: GainsShownRequest) => Promise<void>;

export function useMarkGainsShown(): MarkGainsShown {
  const client = useQueryClient();
  return useCallback(
    async (shown) => {
      client.setQueryData<GainsResponse>(queryKeys.gains, (gains) =>
        gains === undefined ? gains : withoutShown(gains, shown),
      );
      await postGainsShown(shown);
    },
    [client],
  );
}

export function useArtworkFiles(): ArtworkFiles {
  const manifest = useQuery({
    queryKey: queryKeys.artwork,
    queryFn: fetchArtworkManifest,
  }).data;
  return useMemo(() => artworkFilesOf(manifest), [manifest]);
}
