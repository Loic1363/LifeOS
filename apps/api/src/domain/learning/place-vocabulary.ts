import { compareCalendarDates } from "../calendar/calendar-date.js";
import { type Episode, seasonsOf } from "./episodes.js";
import type { Sense, Sighting, Word } from "./vocabulary.js";

export interface MetSighting {
  readonly word: Word;
  readonly sense: Sense;
  readonly sighting: Sighting;
}

export interface EpisodeVocabulary {
  readonly episode: Episode;
  readonly wordCount: number;
  readonly met: readonly MetSighting[];
}

export interface SeasonVocabulary {
  readonly number: number;
  readonly wordCount: number;
  readonly episodes: readonly EpisodeVocabulary[];
}

export interface SeriesVocabularyTotals {
  readonly words: number;
  readonly sightings: number;
  readonly episodes: number;
}

export interface SeriesVocabulary {
  readonly totals: SeriesVocabularyTotals;
  readonly seasons: readonly SeasonVocabulary[];
}

export interface BookVocabularyTotals {
  readonly words: number;
  readonly sightings: number;
}

export interface BookVocabulary {
  readonly totals: BookVocabularyTotals;
  readonly met: readonly MetSighting[];
}

function everySighting(words: readonly Word[]): readonly MetSighting[] {
  return words.flatMap((word) =>
    word.senses.flatMap((sense) =>
      sense.sightings.map((sighting) => ({ word, sense, sighting })),
    ),
  );
}

function oldestFirst(left: MetSighting, right: MetSighting): number {
  return (
    compareCalendarDates(left.sighting.day, right.sighting.day) ||
    left.sighting.id - right.sighting.id
  );
}

function pageOf(met: MetSighting): number | null {
  return met.sighting.place.kind === "book" ? met.sighting.place.page : null;
}

function byPageThenOldest(left: MetSighting, right: MetSighting): number {
  return (
    (pageOf(left) ?? Number.MAX_SAFE_INTEGER) -
      (pageOf(right) ?? Number.MAX_SAFE_INTEGER) || oldestFirst(left, right)
  );
}

function distinctWords(met: readonly MetSighting[]): number {
  return new Set(met.map(({ word }) => word.id)).size;
}

function metByEpisode(
  words: readonly Word[],
): ReadonlyMap<number, readonly MetSighting[]> {
  const byEpisode = new Map<number, MetSighting[]>();
  for (const met of everySighting(words)) {
    const { place } = met.sighting;
    if (place.kind === "episode") {
      byEpisode.set(place.episodeId, [
        ...(byEpisode.get(place.episodeId) ?? []),
        met,
      ]);
    }
  }
  return byEpisode;
}

export function seriesVocabulary(
  episodes: readonly Episode[],
  words: readonly Word[],
): SeriesVocabulary {
  const byEpisode = metByEpisode(words);
  const seasons = seasonsOf(episodes).map((season) => {
    const ofSeason = season.episodes.map((episode) => {
      const met = [...(byEpisode.get(episode.id) ?? [])].sort(oldestFirst);
      return { episode, wordCount: distinctWords(met), met };
    });
    return {
      number: season.number,
      wordCount: distinctWords(ofSeason.flatMap(({ met }) => met)),
      episodes: ofSeason,
    };
  });
  const everyEpisode = seasons.flatMap((season) => season.episodes);
  const inSeries = everyEpisode.flatMap(({ met }) => met);
  return {
    totals: {
      words: distinctWords(inSeries),
      sightings: inSeries.length,
      episodes: everyEpisode.filter(({ met }) => met.length > 0).length,
    },
    seasons,
  };
}

export function bookVocabulary(
  words: readonly Word[],
  bookId: number,
): BookVocabulary {
  const met = everySighting(words)
    .filter(
      ({ sighting }) =>
        sighting.place.kind === "book" && sighting.place.bookId === bookId,
    )
    .sort(byPageThenOldest);
  return {
    totals: { words: distinctWords(met), sightings: met.length },
    met,
  };
}

export function wordsMetInSeries(
  words: readonly Word[],
  seriesId: number,
): number {
  return distinctWords(
    everySighting(words).filter(
      ({ sighting }) =>
        sighting.place.kind === "episode" &&
        sighting.place.seriesId === seriesId,
    ),
  );
}
