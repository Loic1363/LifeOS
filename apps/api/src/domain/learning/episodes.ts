import type { CalendarDate } from "../calendar/calendar-date.js";

export interface Episode {
  readonly id: number;
  readonly season: number;
  readonly number: number;
  readonly title: string;
  readonly airDate: CalendarDate | null;
}

export interface Season {
  readonly number: number;
  readonly episodes: readonly Episode[];
}

export function inSeasonOrder(
  episodes: readonly Episode[],
): readonly Episode[] {
  return [...episodes].sort(
    (left, right) => left.season - right.season || left.number - right.number,
  );
}

export function episodeAfter(
  episodes: readonly Episode[],
  episodeId: number | null,
): Episode | null {
  const ordered = inSeasonOrder(episodes);
  if (episodeId === null) {
    return ordered[0] ?? null;
  }
  const position = ordered.findIndex((episode) => episode.id === episodeId);
  return position === -1 ? null : (ordered[position + 1] ?? null);
}

export function seasonsOf(episodes: readonly Episode[]): readonly Season[] {
  const seasons = new Map<number, Episode[]>();
  for (const episode of inSeasonOrder(episodes)) {
    const season = seasons.get(episode.season) ?? [];
    season.push(episode);
    seasons.set(episode.season, season);
  }
  return [...seasons].map(([number, ofSeason]) => ({
    number,
    episodes: ofSeason,
  }));
}
