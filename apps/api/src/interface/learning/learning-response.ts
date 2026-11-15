import {
  type BookDetail,
  type BookListResponse,
  type BookSearchResponse,
  type BookSummary,
  type EpisodePosition,
  type LearningDayResponse,
  type SeriesDetail,
  type SeriesListResponse,
  type SeriesSearchResponse,
  type SeriesSummary,
  type Viewing as ViewingResponse,
  bookDetailSchema,
  bookListResponseSchema,
  bookSearchResponseSchema,
  learningDayResponseSchema,
  seriesDetailSchema,
  seriesListResponseSchema,
  seriesSearchResponseSchema,
} from "@lifeos/contracts";
import type { BookRecord } from "../../application/learning/book-repository.js";
import type { LearningDay } from "../../application/learning/get-learning-day.js";
import type { BookSearchResult } from "../../application/learning/manage-books.js";
import type { SeriesSearchResult } from "../../application/learning/manage-series.js";
import type { SeriesRecord } from "../../application/learning/series-repository.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { type Episode, seasonsOf } from "../../domain/learning/episodes.js";
import {
  currentPage,
  startedOn,
  withPagesRead,
} from "../../domain/learning/reading-progress.js";
import { seriesProgress } from "../../domain/learning/series-progress.js";
import {
  type Viewing,
  languagesOfNextViewing,
  newestFirst,
  viewingCountByEpisode,
} from "../../domain/learning/viewings.js";
import { wordsMetInSeries } from "../../domain/learning/place-vocabulary.js";
import {
  sightingsInBook,
  sightingsInSeries,
  wordsByEpisode,
  wordsOfBook,
} from "../../domain/learning/vocabulary-places.js";
import type { Word } from "../../domain/learning/vocabulary.js";
import { API_PREFIX } from "../api-prefix.js";

export const OPEN_LIBRARY_SITE = "https://openlibrary.org";

function optionalDate(date: CalendarDate | null): string | null {
  return date === null ? null : formatCalendarDate(date);
}

export function coverUrlOf(coverId: number | null): string | null {
  return coverId === null
    ? null
    : `/${API_PREFIX}/learning/covers/${String(coverId)}`;
}

function toPosition(episode: Episode): EpisodePosition {
  return {
    episodeId: episode.id,
    season: episode.season,
    number: episode.number,
    title: episode.title,
  };
}

function toViewing(viewing: Viewing, episode: Episode): ViewingResponse {
  return {
    id: viewing.id,
    episodeId: episode.id,
    season: episode.season,
    number: episode.number,
    title: episode.title,
    day: formatCalendarDate(viewing.day),
    audioLanguage: viewing.audioLanguage,
    subtitles: viewing.subtitles,
  };
}

function toSeriesSummary(
  series: SeriesRecord,
  words: readonly Word[],
): SeriesSummary {
  const progress = seriesProgress(series.episodes, series.viewings);
  return {
    id: series.id,
    name: series.name,
    premieredYear: series.premiered?.year ?? null,
    endedYear: series.ended?.year ?? null,
    network: series.network,
    status: series.status,
    coverUrl: coverUrlOf(series.coverId),
    progress: {
      episodeCount: progress.episodeCount,
      watchedEpisodes: progress.watchedEpisodes,
      viewingCount: progress.viewingCount,
      latest: progress.latest,
      next: progress.next === null ? null : toPosition(progress.next),
    },
    wordCount: wordsMetInSeries(words, series.id),
  };
}

function viewingsOf(series: SeriesRecord): readonly ViewingResponse[] {
  const episodes = new Map(
    series.episodes.map((episode) => [episode.id, episode]),
  );
  return newestFirst(series.viewings).flatMap((viewing) => {
    const episode = episodes.get(viewing.episodeId);
    return episode === undefined ? [] : [toViewing(viewing, episode)];
  });
}

export function toSeriesSearchResponse(
  results: readonly SeriesSearchResult[],
): SeriesSearchResponse {
  return seriesSearchResponseSchema.parse({
    results: results.map((result) => ({
      tvmazeId: result.tvmazeId,
      name: result.name,
      premieredYear: result.premiered?.year ?? null,
      endedYear: result.ended?.year ?? null,
      network: result.network,
      added: result.added,
    })),
  });
}

export function toSeriesListResponse(
  library: readonly SeriesRecord[],
  words: readonly Word[],
): SeriesListResponse {
  return seriesListResponseSchema.parse({
    series: library.map((series) => toSeriesSummary(series, words)),
  });
}

export function toSeriesDetail(
  series: SeriesRecord,
  words: readonly Word[],
): SeriesDetail {
  const counts = viewingCountByEpisode(series.viewings);
  const met = wordsByEpisode(words);
  return seriesDetailSchema.parse({
    ...toSeriesSummary(series, words),
    tvmazeUrl: series.tvmazeUrl,
    refreshedAt: series.refreshedAt.toISOString(),
    seasons: seasonsOf(series.episodes).map((season) => {
      const episodes = season.episodes.map((episode) => ({
        id: episode.id,
        number: episode.number,
        title: episode.title,
        airDate: optionalDate(episode.airDate),
        viewingCount: counts.get(episode.id) ?? 0,
        words: [...(met.get(episode.id) ?? [])],
      }));
      return {
        number: season.number,
        wordCount: new Set(
          episodes.flatMap((episode) =>
            episode.words.map((word) => word.wordId),
          ),
        ).size,
        episodes,
      };
    }),
    viewings: viewingsOf(series),
    viewingDefaults: languagesOfNextViewing(series.viewings),
    sightingCount: sightingsInSeries(words, series.id),
  });
}

function toBookSummary(book: BookRecord): BookSummary {
  return {
    id: book.id,
    title: book.title,
    authors: [...book.authors],
    language: book.language,
    pageCount: book.pageCount,
    status: book.status,
    coverUrl: coverUrlOf(book.coverId),
    currentPage: currentPage(book.marks),
    startedOn: optionalDate(startedOn(book.marks)),
    finishedOn: optionalDate(book.finishedOn),
  };
}

function openLibraryUrlOf(book: BookRecord): string | null {
  if (book.openLibraryEditionKey !== null) {
    return `${OPEN_LIBRARY_SITE}/books/${book.openLibraryEditionKey}`;
  }
  return book.openLibraryWorkKey === null
    ? null
    : `${OPEN_LIBRARY_SITE}/works/${book.openLibraryWorkKey}`;
}

export function toBookSearchResponse(
  results: readonly BookSearchResult[],
): BookSearchResponse {
  return bookSearchResponseSchema.parse({
    results: results.map((result) => ({ ...result })),
  });
}

export function toBookListResponse(
  shelf: readonly BookRecord[],
): BookListResponse {
  return bookListResponseSchema.parse({ books: shelf.map(toBookSummary) });
}

export function toBookDetail(
  book: BookRecord,
  words: readonly Word[],
): BookDetail {
  return bookDetailSchema.parse({
    ...toBookSummary(book),
    openLibraryUrl: openLibraryUrlOf(book),
    progress: [...withPagesRead(book.marks)].reverse().map((entry) => ({
      day: formatCalendarDate(entry.day),
      page: entry.page,
      pagesRead: entry.pagesRead,
    })),
    words: [...wordsOfBook(words, book.id)],
    sightingCount: sightingsInBook(words, book.id),
  });
}

export function toLearningDayResponse(day: LearningDay): LearningDayResponse {
  return learningDayResponseSchema.parse({
    date: formatCalendarDate(day.date),
    viewings: day.viewings.map(({ series, episode, viewing, wordCount }) => ({
      ...toViewing(viewing, episode),
      seriesId: series.id,
      seriesName: series.name,
      wordCount,
    })),
    reading: day.reading.map(({ book, page, pagesRead }) => ({
      bookId: book.id,
      title: book.title,
      page,
      pagesRead,
    })),
    totals: day.totals,
    watching: day.watching.map(({ series, next, defaults }) => ({
      seriesId: series.id,
      name: series.name,
      next: next === null ? null : toPosition(next),
      defaults,
    })),
    books: day.books.map(({ book, pageOnDay, pageBefore }) => ({
      bookId: book.id,
      title: book.title,
      pageCount: book.pageCount,
      pageOnDay,
      pageBefore,
    })),
  });
}
