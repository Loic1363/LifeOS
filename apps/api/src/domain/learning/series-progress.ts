import { type Episode, episodeAfter } from "./episodes.js";
import {
  type Viewing,
  latestViewing,
  viewingCountByEpisode,
} from "./viewings.js";

export interface LatestPosition {
  readonly season: number;
  readonly number: number;
  readonly seasonEpisodeCount: number;
}

export interface SeriesProgress {
  readonly episodeCount: number;
  readonly watchedEpisodes: number;
  readonly viewingCount: number;
  readonly latest: LatestPosition | null;
  readonly next: Episode | null;
}

function positionOf(
  episode: Episode,
  episodes: readonly Episode[],
): LatestPosition {
  return {
    season: episode.season,
    number: episode.number,
    seasonEpisodeCount: episodes.filter(
      (other) => other.season === episode.season,
    ).length,
  };
}

export function nextEpisode(
  episodes: readonly Episode[],
  viewings: readonly Viewing[],
): Episode | null {
  return episodeAfter(episodes, latestViewing(viewings)?.episodeId ?? null);
}

export function seriesProgress(
  episodes: readonly Episode[],
  viewings: readonly Viewing[],
): SeriesProgress {
  const latest = latestViewing(viewings);
  const latestEpisode =
    latest === null
      ? undefined
      : episodes.find((episode) => episode.id === latest.episodeId);
  return {
    episodeCount: episodes.length,
    watchedEpisodes: viewingCountByEpisode(viewings).size,
    viewingCount: viewings.length,
    latest:
      latestEpisode === undefined ? null : positionOf(latestEpisode, episodes),
    next: nextEpisode(episodes, viewings),
  };
}
