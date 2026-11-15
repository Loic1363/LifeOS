import {
  type BookCatalog,
  type CatalogBookResult,
  CatalogUnavailableError,
} from "../../application/learning/catalogs.js";
import type { CoverImage } from "../../application/learning/cover-image.js";
import type { LearningLanguage } from "../../domain/learning/learning-values.js";
import { asObject, objectsOf, readNumber } from "../garmin/json-reader.js";
import { type CatalogHttp, NOT_IN_CATALOG } from "./catalog-http.js";
import {
  OPEN_LIBRARY_LANGUAGE_PARAMETER,
  coverIdsOf,
  pageCountOf,
  toBookResult,
} from "./open-library-mapping.js";
import { normalizeSearchText, withLastWordOrItsPrefix } from "./search-text.js";
import type { TimedCache } from "./timed-cache.js";

export const BOOK_SEARCH_LIMIT = 8;
export const WORK_EDITIONS_LIMIT = 50;

export const BOOK_SEARCH_FIELDS = [
  "key",
  "title",
  "author_name",
  "first_publish_year",
  "number_of_pages_median",
  "cover_i",
  "editions",
  "editions.key",
  "editions.title",
  "editions.language",
  "editions.cover_i",
].join(",");

export interface OpenLibraryAddresses {
  readonly api: string;
  readonly covers: string;
}

function unexpected(request: string): CatalogUnavailableError {
  return new CatalogUnavailableError(
    "open_library",
    "unexpected_response",
    `Open Library answered the ${request} request with an unexpected body`,
  );
}

export class OpenLibraryClient implements BookCatalog {
  constructor(
    private readonly http: CatalogHttp,
    private readonly addresses: OpenLibraryAddresses,
    private readonly searches: TimedCache<readonly CatalogBookResult[]>,
  ) {}

  async search(
    text: string,
    language: LearningLanguage,
  ): Promise<readonly CatalogBookResult[]> {
    const key = `${language}:${normalizeSearchText(text)}`;
    const cached = this.searches.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const request = "book search";
    const parameters = new URLSearchParams({
      q: withLastWordOrItsPrefix(text),
      lang: OPEN_LIBRARY_LANGUAGE_PARAMETER[language],
      limit: String(BOOK_SEARCH_LIMIT),
      fields: BOOK_SEARCH_FIELDS,
    });
    const body = asObject(
      await this.http.getJson(
        `${this.addresses.api}/search.json?${parameters.toString()}`,
        request,
      ),
    );
    if (body === null || !Array.isArray(body["docs"])) {
      throw unexpected(request);
    }
    const results = objectsOf(body["docs"]).flatMap((work) => {
      const result = toBookResult(work);
      return result === null ? [] : [result];
    });
    this.searches.set(key, results);
    return results;
  }

  async editionPageCount(editionKey: string): Promise<number | null> {
    const request = "edition";
    const body = await this.http.getJson(
      `${this.addresses.api}/books/${encodeURIComponent(editionKey)}.json`,
      request,
    );
    if (body === NOT_IN_CATALOG) {
      return null;
    }
    const edition = asObject(body);
    if (edition === null) {
      throw unexpected(request);
    }
    return pageCountOf(readNumber(edition, "number_of_pages"));
  }

  async editionCoverIds(workKey: string): Promise<readonly number[]> {
    const request = "editions";
    const body = await this.http.getJson(
      `${this.addresses.api}/works/${encodeURIComponent(workKey)}/editions.json?limit=${String(WORK_EDITIONS_LIMIT)}`,
      request,
    );
    if (body === NOT_IN_CATALOG) {
      return [];
    }
    const editions = asObject(body);
    if (editions === null || !Array.isArray(editions["entries"])) {
      throw unexpected(request);
    }
    return coverIdsOf(objectsOf(editions["entries"]));
  }

  cover(coverId: number): Promise<CoverImage | null> {
    return this.http.getImage(
      `${this.addresses.covers}/b/id/${String(coverId)}-L.jpg?default=false`,
    );
  }
}
