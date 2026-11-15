import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { LearningLanguage } from "../../domain/learning/learning-values.js";
import type { CoverImage } from "./cover-image.js";

export const DICTIONARY_SERVICES = [
  "free_dictionary",
  "kaikki",
  "my_memory",
  "deepl",
] as const;

export type DictionaryService = (typeof DICTIONARY_SERVICES)[number];

export type CatalogName = "tvmaze" | "open_library" | DictionaryService;

export type CatalogFailure =
  "unreachable" | "rate_limited" | "allowance_used_up" | "unexpected_response";

export class CatalogUnavailableError extends Error {
  readonly catalog: CatalogName;
  readonly failure: CatalogFailure;

  constructor(catalog: CatalogName, failure: CatalogFailure, message: string) {
    super(message);
    this.name = "CatalogUnavailableError";
    this.catalog = catalog;
    this.failure = failure;
  }
}

export function isCatalogUnavailableError(
  error: unknown,
): error is CatalogUnavailableError {
  return error instanceof CatalogUnavailableError;
}

export function isDictionaryUnavailableError(
  error: unknown,
): error is CatalogUnavailableError {
  return (
    isCatalogUnavailableError(error) &&
    DICTIONARY_SERVICES.some((service) => service === error.catalog)
  );
}

export interface CatalogSeriesResult {
  readonly tvmazeId: number;
  readonly name: string;
  readonly premiered: CalendarDate | null;
  readonly ended: CalendarDate | null;
  readonly network: string | null;
}

export interface CatalogEpisode {
  readonly tvmazeId: number;
  readonly season: number;
  readonly number: number;
  readonly title: string;
  readonly airDate: CalendarDate | null;
}

export interface CatalogSeries extends CatalogSeriesResult {
  readonly tvmazeUrl: string | null;
  readonly imageUrls: readonly string[];
  readonly episodes: readonly CatalogEpisode[];
}

export interface SeriesCatalog {
  search(text: string): Promise<readonly CatalogSeriesResult[]>;
  load(tvmazeId: number): Promise<CatalogSeries | null>;
  image(url: string): Promise<CoverImage | null>;
}

export interface CatalogBookResult {
  readonly workKey: string;
  readonly editionKey: string | null;
  readonly title: string;
  readonly authors: readonly string[];
  readonly firstPublishYear: number | null;
  readonly language: LearningLanguage | null;
  readonly pageCount: number | null;
  readonly coverId: number | null;
}

export interface BookCatalog {
  search(
    text: string,
    language: LearningLanguage,
  ): Promise<readonly CatalogBookResult[]>;
  editionPageCount(editionKey: string): Promise<number | null>;
  editionCoverIds(workKey: string): Promise<readonly number[]>;
  cover(coverId: number): Promise<CoverImage | null>;
}

export const SERIES_CATALOG = Symbol("SeriesCatalog");
export const BOOK_CATALOG = Symbol("BookCatalog");
