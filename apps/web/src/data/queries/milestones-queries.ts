import type {
  AchievementsResponse,
  ArtworkManifestResponse,
  CharacterResponse,
} from "@lifeos/contracts";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  fetchAchievements,
  fetchArtworkManifest,
  fetchCharacter,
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

export function useArtworkFiles(): ArtworkFiles {
  const manifest = useQuery({
    queryKey: queryKeys.artwork,
    queryFn: fetchArtworkManifest,
  }).data;
  return useMemo(() => artworkFilesOf(manifest), [manifest]);
}
