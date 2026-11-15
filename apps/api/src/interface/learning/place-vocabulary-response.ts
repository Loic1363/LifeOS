import {
  type BookVocabulary,
  type SeriesVocabulary,
  type VocabularyEntry,
  bookVocabularySchema,
  seriesVocabularySchema,
} from "@lifeos/contracts";
import type { BookRecord } from "../../application/learning/book-repository.js";
import type { SeriesRecord } from "../../application/learning/series-repository.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type MetSighting,
  bookVocabulary,
  seriesVocabulary,
} from "../../domain/learning/place-vocabulary.js";
import { seriesProgress } from "../../domain/learning/series-progress.js";
import type { Word } from "../../domain/learning/vocabulary.js";
import { coverUrlOf } from "./learning-response.js";
import { pronunciationUrlOf } from "./vocabulary-response.js";

function toEntry({ word, sense, sighting }: MetSighting): VocabularyEntry {
  return {
    sightingId: sighting.id,
    day: formatCalendarDate(sighting.day),
    line: sighting.line,
    contextNote: sighting.contextNote,
    word: {
      id: word.id,
      term: word.term,
      phonetic: word.phonetic,
      audioUrl: pronunciationUrlOf(word.audioId),
    },
    sense: {
      id: sense.id,
      partOfSpeech: sense.partOfSpeech,
      translation: sense.translation,
      ownNote: sense.ownNote,
    },
  };
}

function pageOf({ sighting }: MetSighting): number | null {
  return sighting.place.kind === "book" ? sighting.place.page : null;
}

export function toSeriesVocabulary(
  series: SeriesRecord,
  words: readonly Word[],
): SeriesVocabulary {
  const vocabulary = seriesVocabulary(series.episodes, words);
  return seriesVocabularySchema.parse({
    seriesId: series.id,
    name: series.name,
    coverUrl: coverUrlOf(series.coverId),
    totals: vocabulary.totals,
    latestViewingSeason:
      seriesProgress(series.episodes, series.viewings).latest?.season ?? null,
    seasons: vocabulary.seasons.map((season) => ({
      number: season.number,
      wordCount: season.wordCount,
      episodes: season.episodes.map(({ episode, wordCount, met }) => ({
        id: episode.id,
        number: episode.number,
        title: episode.title,
        wordCount,
        entries: met.map(toEntry),
      })),
    })),
  });
}

export function toBookVocabulary(
  book: BookRecord,
  words: readonly Word[],
): BookVocabulary {
  const vocabulary = bookVocabulary(words, book.id);
  return bookVocabularySchema.parse({
    bookId: book.id,
    title: book.title,
    authors: [...book.authors],
    coverUrl: coverUrlOf(book.coverId),
    totals: vocabulary.totals,
    entries: vocabulary.met.map((met) => ({
      ...toEntry(met),
      page: pageOf(met),
    })),
  });
}
