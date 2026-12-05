import { normalizeTerm } from "./vocabulary-term.js";
import {
  type Sense,
  type Sighting,
  type SightingPlace,
  type Word,
  latestSighting,
  meaningOf,
  newestSightingFirst,
  sightingCount,
  sightingsOf,
} from "./vocabulary.js";

export const VOCABULARY_SORTS = ["recent", "alphabetical", "most_met"] as const;

export type VocabularySort = (typeof VOCABULARY_SORTS)[number];

export interface VocabularyFilter {
  readonly text?: string | undefined;
  readonly seriesId?: number | undefined;
  readonly season?: number | undefined;
  readonly episodeId?: number | undefined;
  readonly bookId?: number | undefined;
  readonly videoId?: number | undefined;
}

const DIACRITICS = /\p{Diacritic}/gu;

function latestSightingOfSense(sense: Sense): Sighting | null {
  return [...sense.sightings].sort(newestSightingFirst)[0] ?? null;
}

function mostRecentlyMetFirst(left: Sense, right: Sense): number {
  const leftLatest = latestSightingOfSense(left);
  const rightLatest = latestSightingOfSense(right);
  if (leftLatest === null || rightLatest === null) {
    return (
      Number(leftLatest === null) - Number(rightLatest === null) ||
      left.id - right.id
    );
  }
  return newestSightingFirst(leftLatest, rightLatest);
}

export function meaningsOf(word: Word): readonly string[] {
  return [...word.senses].sort(mostRecentlyMetFirst).flatMap((sense) => {
    const meaning = meaningOf(sense);
    return meaning === null ? [] : [meaning];
  });
}

function searchable(text: string): string {
  return text.normalize("NFD").replace(DIACRITICS, "").toLocaleLowerCase("en");
}

function mentions(word: Word, text: string): boolean {
  const wanted = searchable(normalizeTerm(text));
  if (wanted === "") {
    return true;
  }
  return [
    word.term,
    ...word.senses.flatMap((sense) => [sense.translation, sense.ownNote]),
  ].some(
    (candidate) => candidate !== null && searchable(candidate).includes(wanted),
  );
}

function isPlaceFilter(filter: VocabularyFilter): boolean {
  return (
    filter.seriesId !== undefined ||
    filter.season !== undefined ||
    filter.episodeId !== undefined ||
    filter.bookId !== undefined ||
    filter.videoId !== undefined
  );
}

function isSeriesFilter(filter: VocabularyFilter): boolean {
  return (
    filter.seriesId !== undefined ||
    filter.season !== undefined ||
    filter.episodeId !== undefined
  );
}

function metIn(place: SightingPlace, filter: VocabularyFilter): boolean {
  if (place.kind === "book") {
    return (
      filter.bookId === place.bookId &&
      filter.videoId === undefined &&
      !isSeriesFilter(filter)
    );
  }
  if (place.kind === "video") {
    return (
      filter.videoId === place.videoId &&
      filter.bookId === undefined &&
      !isSeriesFilter(filter)
    );
  }
  return (
    filter.bookId === undefined &&
    filter.videoId === undefined &&
    (filter.seriesId === undefined || filter.seriesId === place.seriesId) &&
    (filter.season === undefined || filter.season === place.season) &&
    (filter.episodeId === undefined || filter.episodeId === place.episodeId)
  );
}

export function matchesFilter(word: Word, filter: VocabularyFilter): boolean {
  if (filter.text !== undefined && !mentions(word, filter.text)) {
    return false;
  }
  return (
    !isPlaceFilter(filter) ||
    sightingsOf(word).some((sighting) => metIn(sighting.place, filter))
  );
}

function alphabetically(left: Word, right: Word): number {
  return (
    normalizeTerm(left.term).localeCompare(normalizeTerm(right.term), "en") ||
    left.id - right.id
  );
}

function mostRecentFirst(left: Word, right: Word): number {
  const leftLatest = latestSighting(left);
  const rightLatest = latestSighting(right);
  if (leftLatest === null || rightLatest === null) {
    return (
      Number(leftLatest === null) - Number(rightLatest === null) ||
      right.id - left.id
    );
  }
  return newestSightingFirst(leftLatest, rightLatest);
}

function mostMetFirst(left: Word, right: Word): number {
  return (
    sightingCount(right) - sightingCount(left) || alphabetically(left, right)
  );
}

const WORD_ORDERS: Readonly<
  Record<VocabularySort, (left: Word, right: Word) => number>
> = {
  recent: mostRecentFirst,
  alphabetical: alphabetically,
  most_met: mostMetFirst,
};

export function sortWords(
  words: readonly Word[],
  sort: VocabularySort,
): readonly Word[] {
  return [...words].sort(WORD_ORDERS[sort]);
}

export function selectWords(
  words: readonly Word[],
  filter: VocabularyFilter,
  sort: VocabularySort,
): readonly Word[] {
  return sortWords(
    words.filter((word) => matchesFilter(word, filter)),
    sort,
  );
}
