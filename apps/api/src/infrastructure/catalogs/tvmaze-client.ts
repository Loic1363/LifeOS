import {
  type CatalogSeries,
  type CatalogSeriesResult,
  CatalogUnavailableError,
  type SeriesCatalog,
} from "../../application/learning/catalogs.js";
import type { CoverImage } from "../../application/learning/cover-image.js";
import { asObject, objectsOf } from "../garmin/json-reader.js";
import { type CatalogHttp, NOT_IN_CATALOG } from "./catalog-http.js";
import {
  containsTypedText,
  normalizeSearchText,
  withoutLastWord,
} from "./search-text.js";
import type { TimedCache } from "./timed-cache.js";
import { toCatalogSeries, toSeriesResult } from "./tvmaze-mapping.js";

function unexpected(request: string): CatalogUnavailableError {
  return new CatalogUnavailableError(
    "tvmaze",
    "unexpected_response",
    `TVmaze answered the ${request} request with an unexpected body`,
  );
}

function typedTextFirst(
  results: readonly CatalogSeriesResult[],
  typed: string,
): readonly CatalogSeriesResult[] {
  return [
    ...results.filter((result) => containsTypedText(result.name, typed)),
    ...results.filter((result) => !containsTypedText(result.name, typed)),
  ];
}

function withoutRepeats(
  results: readonly CatalogSeriesResult[],
): readonly CatalogSeriesResult[] {
  const seen = new Set<number>();
  return results.filter((result) => {
    if (seen.has(result.tvmazeId)) {
      return false;
    }
    seen.add(result.tvmazeId);
    return true;
  });
}

export class TvmazeClient implements SeriesCatalog {
  constructor(
    private readonly http: CatalogHttp,
    private readonly baseUrl: string,
    private readonly searches: TimedCache<readonly CatalogSeriesResult[]>,
  ) {}

  async search(text: string): Promise<readonly CatalogSeriesResult[]> {
    const key = normalizeSearchText(text);
    const cached = this.searches.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const shorter = withoutLastWord(text);
    const asTyped = await this.shows(text);
    const completingTheTypedText =
      shorter === null
        ? []
        : (await this.shows(shorter)).filter((result) =>
            containsTypedText(result.name, text),
          );
    const results = typedTextFirst(
      withoutRepeats([...asTyped, ...completingTheTypedText]),
      text,
    );
    this.searches.set(key, results);
    return results;
  }

  async load(tvmazeId: number): Promise<CatalogSeries | null> {
    const request = "show";
    const body = await this.http.getJson(
      `${this.baseUrl}/shows/${String(tvmazeId)}?embed[]=episodes`,
      request,
    );
    if (body === NOT_IN_CATALOG) {
      return null;
    }
    const show = asObject(body);
    const series = show === null ? null : toCatalogSeries(show);
    if (series === null) {
      throw unexpected(request);
    }
    return series;
  }

  image(url: string): Promise<CoverImage | null> {
    return this.http.getImage(url);
  }

  private async shows(text: string): Promise<readonly CatalogSeriesResult[]> {
    const request = "show search";
    const body = await this.http.getJson(
      `${this.baseUrl}/search/shows?q=${encodeURIComponent(text)}`,
      request,
    );
    if (!Array.isArray(body)) {
      throw unexpected(request);
    }
    return objectsOf(body).flatMap((item) => {
      const show = asObject(item["show"]);
      const result = show === null ? null : toSeriesResult(show);
      return result === null ? [] : [result];
    });
  }
}
