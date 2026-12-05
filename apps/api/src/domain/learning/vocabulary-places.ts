import { normalizeTerm } from "./vocabulary-term.js";
import { sortWords } from "./vocabulary-list.js";
import {
  type EpisodePlace,
  type Word,
  meaningOf,
  sightingsOf,
} from "./vocabulary.js";

export interface PlaceWord {
  readonly wordId: number;
  readonly term: string;
  readonly meaning: string | null;
}

export interface BookWord extends PlaceWord {
  readonly page: number | null;
}

export interface EpisodeFilterOption {
  readonly episodeId: number;
  readonly number: number;
  readonly title: string;
}

export interface SeasonFilterOption {
  readonly number: number;
  readonly episodes: readonly EpisodeFilterOption[];
}

export interface SeriesFilterOption {
  readonly seriesId: number;
  readonly name: string;
  readonly seasons: readonly SeasonFilterOption[];
}

export interface BookFilterOption {
  readonly bookId: number;
  readonly title: string;
}

export interface VideoFilterOption {
  readonly videoId: number;
  readonly title: string;
}

export interface VocabularyFilterOptions {
  readonly series: readonly SeriesFilterOption[];
  readonly books: readonly BookFilterOption[];
  readonly videos: readonly VideoFilterOption[];
}

export function wordsByEpisode(
  words: readonly Word[],
): ReadonlyMap<number, readonly PlaceWord[]> {
  const byEpisode = new Map<number, PlaceWord[]>();
  for (const word of sortWords(words, "alphabetical")) {
    for (const sense of word.senses) {
      for (const { place } of sense.sightings) {
        if (place.kind !== "episode") {
          continue;
        }
        const met = byEpisode.get(place.episodeId) ?? [];
        if (!met.some((other) => other.wordId === word.id)) {
          met.push({
            wordId: word.id,
            term: word.term,
            meaning: meaningOf(sense),
          });
        }
        byEpisode.set(place.episodeId, met);
      }
    }
  }
  return byEpisode;
}

function byPageThenTerm(left: BookWord, right: BookWord): number {
  return (
    (left.page ?? Number.MAX_SAFE_INTEGER) -
      (right.page ?? Number.MAX_SAFE_INTEGER) ||
    normalizeTerm(left.term).localeCompare(normalizeTerm(right.term), "en")
  );
}

export function wordsOfBook(
  words: readonly Word[],
  bookId: number,
): readonly BookWord[] {
  const met: BookWord[] = [];
  for (const word of words) {
    for (const sense of word.senses) {
      for (const { place } of sense.sightings) {
        if (
          place.kind === "book" &&
          place.bookId === bookId &&
          !met.some((other) => other.wordId === word.id)
        ) {
          met.push({
            wordId: word.id,
            term: word.term,
            meaning: meaningOf(sense),
            page: place.page,
          });
        }
      }
    }
  }
  return met.sort(byPageThenTerm);
}

export function wordsByVideo(
  words: readonly Word[],
): ReadonlyMap<number, readonly PlaceWord[]> {
  const byVideo = new Map<number, PlaceWord[]>();
  for (const word of sortWords(words, "alphabetical")) {
    for (const sense of word.senses) {
      for (const { place } of sense.sightings) {
        if (place.kind !== "video") {
          continue;
        }
        const met = byVideo.get(place.videoId) ?? [];
        if (!met.some((other) => other.wordId === word.id)) {
          met.push({
            wordId: word.id,
            term: word.term,
            meaning: meaningOf(sense),
          });
        }
        byVideo.set(place.videoId, met);
      }
    }
  }
  return byVideo;
}

export function sightingsInVideo(
  words: readonly Word[],
  videoId: number,
): number {
  return words
    .flatMap(sightingsOf)
    .filter(({ place }) => place.kind === "video" && place.videoId === videoId)
    .length;
}

export function sightingsInSeries(
  words: readonly Word[],
  seriesId: number,
): number {
  return words
    .flatMap(sightingsOf)
    .filter(
      ({ place }) => place.kind === "episode" && place.seriesId === seriesId,
    ).length;
}

export function sightingsInBook(
  words: readonly Word[],
  bookId: number,
): number {
  return words
    .flatMap(sightingsOf)
    .filter(({ place }) => place.kind === "book" && place.bookId === bookId)
    .length;
}

function seasonsMet(
  places: readonly EpisodePlace[],
): readonly SeasonFilterOption[] {
  const seasons = new Map<number, Map<number, EpisodeFilterOption>>();
  for (const place of places) {
    const episodes =
      seasons.get(place.season) ?? new Map<number, EpisodeFilterOption>();
    episodes.set(place.episodeId, {
      episodeId: place.episodeId,
      number: place.number,
      title: place.title,
    });
    seasons.set(place.season, episodes);
  }
  return [...seasons]
    .sort(([left], [right]) => left - right)
    .map(([number, episodes]) => ({
      number,
      episodes: [...episodes.values()].sort(
        (left, right) => left.number - right.number,
      ),
    }));
}

export function filterOptionsOf(
  words: readonly Word[],
): VocabularyFilterOptions {
  const places = words.flatMap(sightingsOf).map((sighting) => sighting.place);
  const series = new Map<number, EpisodePlace[]>();
  const books = new Map<number, BookFilterOption>();
  const videos = new Map<number, VideoFilterOption>();
  for (const place of places) {
    if (place.kind === "book") {
      books.set(place.bookId, { bookId: place.bookId, title: place.title });
    } else if (place.kind === "video") {
      videos.set(place.videoId, { videoId: place.videoId, title: place.title });
    } else {
      series.set(place.seriesId, [
        ...(series.get(place.seriesId) ?? []),
        place,
      ]);
    }
  }
  return {
    series: [...series]
      .map(([seriesId, met]) => ({
        seriesId,
        name: met[0]?.seriesName ?? "",
        seasons: seasonsMet(met),
      }))
      .sort((left, right) => left.name.localeCompare(right.name, "en")),
    books: [...books.values()].sort((left, right) =>
      left.title.localeCompare(right.title, "en"),
    ),
    videos: [...videos.values()].sort(
      (left, right) =>
        left.title.localeCompare(right.title, "en") ||
        left.videoId - right.videoId,
    ),
  };
}
