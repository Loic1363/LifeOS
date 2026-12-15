import type {
  AddBookInput,
  BookDetail,
  BookListResponse,
  BookSearchResponse,
  BookUpdateInput,
  BookVocabulary,
  CalendarDateText,
  LearningDayResponse,
  LearningLanguage,
  LearningStatus,
  NextViewingInput,
  SeriesDetail,
  SeriesListResponse,
  SeriesSearchResponse,
  SeriesVocabulary,
  ViewingInput,
  ViewingUpdateInput,
} from "@lifeos/contracts";
import { CATALOG_SEARCH_MIN_LENGTH } from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  deleteBook,
  deleteReadingProgress,
  deleteSeries,
  deleteViewing,
  fetchBook,
  fetchBookList,
  fetchBookVocabulary,
  fetchLearningDay,
  fetchSeries,
  fetchSeriesList,
  fetchSeriesVocabulary,
  postBook,
  postNextViewing,
  postSeries,
  postSeriesRefresh,
  postViewing,
  putBook,
  putBookCover,
  putReadingProgress,
  putSeriesStatus,
  putViewing,
  searchBooks,
  searchSeries,
} from "../endpoints/learning-endpoints";
import { ApiError } from "../http/api-error";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export const CATALOG_SEARCH_STALE_MILLISECONDS = 600_000;

export function isCatalogUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.code === "catalog_unavailable";
}

export function isSearchable(text: string): boolean {
  return text.trim().length >= CATALOG_SEARCH_MIN_LENGTH;
}

export function useSeriesLibrary(): ServerState<SeriesListResponse> {
  return useQuery({
    queryKey: queryKeys.learningSeriesList,
    queryFn: fetchSeriesList,
  });
}

export function useSeriesDetail(
  id: number | undefined,
): ServerState<SeriesDetail> {
  return useQuery({
    queryKey: queryKeys.learningSeries(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchSeries(id),
  });
}

export function useSeriesVocabulary(
  id: number | undefined,
): ServerState<SeriesVocabulary> {
  return useQuery({
    queryKey: queryKeys.learningSeriesVocabulary(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchSeriesVocabulary(id),
  });
}

export function useBookShelf(): ServerState<BookListResponse> {
  return useQuery({
    queryKey: queryKeys.learningBooks,
    queryFn: fetchBookList,
  });
}

export function useBookDetail(id: number | undefined): ServerState<BookDetail> {
  return useQuery({
    queryKey: queryKeys.learningBook(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchBook(id),
  });
}

export function useBookVocabulary(
  id: number | undefined,
): ServerState<BookVocabulary> {
  return useQuery({
    queryKey: queryKeys.learningBookVocabulary(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchBookVocabulary(id),
  });
}

export function useLearningDay(
  date: CalendarDateText | undefined,
): ServerState<LearningDayResponse> {
  return useQuery({
    queryKey: queryKeys.learningDay(date ?? ""),
    queryFn: date === undefined ? skipToken : () => fetchLearningDay(date),
    placeholderData: (previous) => previous,
  });
}

export function useSeriesSearch(
  text: string,
): ServerState<SeriesSearchResponse> {
  const typed = text.trim();
  return useQuery({
    queryKey: queryKeys.seriesSearch(typed),
    queryFn: isSearchable(typed) ? () => searchSeries(typed) : skipToken,
    staleTime: CATALOG_SEARCH_STALE_MILLISECONDS,
    retry: false,
  });
}

export function useBookSearch(
  text: string,
  language: LearningLanguage,
): ServerState<BookSearchResponse> {
  const typed = text.trim();
  return useQuery({
    queryKey: queryKeys.bookSearch(typed, language),
    queryFn: isSearchable(typed)
      ? () => searchBooks(typed, language)
      : skipToken,
    staleTime: CATALOG_SEARCH_STALE_MILLISECONDS,
    retry: false,
  });
}

export interface LearningActions {
  readonly addSeries: (tvmazeId: number) => Promise<SeriesDetail>;
  readonly setSeriesStatus: (
    id: number,
    status: LearningStatus,
  ) => Promise<SeriesDetail>;
  readonly refreshSeries: (id: number) => Promise<SeriesDetail>;
  readonly removeSeries: (id: number) => Promise<void>;
  readonly markNextEpisode: (
    seriesId: number,
    input: NextViewingInput,
  ) => Promise<SeriesDetail>;
  readonly markEpisode: (
    seriesId: number,
    input: ViewingInput,
  ) => Promise<SeriesDetail>;
  readonly updateViewing: (
    viewingId: number,
    input: ViewingUpdateInput,
  ) => Promise<SeriesDetail>;
  readonly removeViewing: (viewingId: number) => Promise<void>;
  readonly addBook: (input: AddBookInput) => Promise<BookDetail>;
  readonly updateBook: (
    id: number,
    input: BookUpdateInput,
  ) => Promise<BookDetail>;
  readonly changeBookCover: (id: number, image: Blob) => Promise<BookDetail>;
  readonly removeBook: (id: number) => Promise<void>;
  readonly enterPage: (
    bookId: number,
    day: CalendarDateText,
    page: number,
  ) => Promise<BookDetail>;
  readonly removePage: (
    bookId: number,
    day: CalendarDateText,
  ) => Promise<BookDetail>;
}

async function reloadLearning(client: QueryClient): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.allLearning }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
    client.invalidateQueries({ queryKey: queryKeys.allStatistics }),
    client.invalidateQueries({ queryKey: queryKeys.allPlans }),
    client.invalidateQueries({ queryKey: queryKeys.allOccurrences }),
  ]);
}

async function reloadWithSearches(client: QueryClient): Promise<void> {
  await Promise.all([
    reloadLearning(client),
    client.invalidateQueries({ queryKey: queryKeys.allLearningSearches }),
  ]);
}

async function showSeries(
  client: QueryClient,
  saved: Promise<SeriesDetail>,
): Promise<SeriesDetail> {
  const series = await saved;
  client.setQueryData(queryKeys.learningSeries(series.id), series);
  await reloadLearning(client);
  return series;
}

async function showBook(
  client: QueryClient,
  saved: Promise<BookDetail>,
): Promise<BookDetail> {
  const book = await saved;
  client.setQueryData(queryKeys.learningBook(book.id), book);
  await reloadLearning(client);
  return book;
}

export function learningActions(client: QueryClient): LearningActions {
  return {
    addSeries: async (tvmazeId) => {
      const series = await postSeries(tvmazeId);
      await reloadWithSearches(client);
      return series;
    },
    setSeriesStatus: (id, status) =>
      showSeries(client, putSeriesStatus(id, status)),
    refreshSeries: (id) => showSeries(client, postSeriesRefresh(id)),
    removeSeries: async (id) => {
      await deleteSeries(id);
      client.removeQueries({ queryKey: queryKeys.learningSeries(id) });
      await reloadWithSearches(client);
    },
    markNextEpisode: (seriesId, input) =>
      showSeries(client, postNextViewing(seriesId, input)),
    markEpisode: (seriesId, input) =>
      showSeries(client, postViewing(seriesId, input)),
    updateViewing: (viewingId, input) =>
      showSeries(client, putViewing(viewingId, input)),
    removeViewing: async (viewingId) => {
      await deleteViewing(viewingId);
      await reloadLearning(client);
    },
    addBook: async (input) => {
      const book = await postBook(input);
      await reloadWithSearches(client);
      return book;
    },
    updateBook: (id, input) => showBook(client, putBook(id, input)),
    changeBookCover: (id, image) => showBook(client, putBookCover(id, image)),
    removeBook: async (id) => {
      await deleteBook(id);
      client.removeQueries({ queryKey: queryKeys.learningBook(id) });
      await reloadWithSearches(client);
    },
    enterPage: (bookId, day, page) =>
      showBook(client, putReadingProgress(bookId, day, page)),
    removePage: (bookId, day) =>
      showBook(client, deleteReadingProgress(bookId, day)),
  };
}

export function useLearningActions(): LearningActions {
  const client = useQueryClient();
  return useMemo(() => learningActions(client), [client]);
}
