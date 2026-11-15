import type {
  BookCatalog,
  SeriesCatalog,
} from "../../application/learning/catalogs.js";
import {
  CatalogHttp,
  type FetchFunction,
  type Now,
  type Pause,
  waitFor,
} from "./catalog-http.js";
import { OpenLibraryClient } from "./open-library-client.js";
import { TimedCache } from "./timed-cache.js";
import { TvmazeClient } from "./tvmaze-client.js";

export const TVMAZE_API_URL = "https://api.tvmaze.com";
export const OPEN_LIBRARY_API_URL = "https://openlibrary.org";
export const OPEN_LIBRARY_COVERS_URL = "https://covers.openlibrary.org";

export const APPLICATION_USER_AGENT = "LifeOS";
export const TVMAZE_PAUSE_MILLISECONDS = 500;
export const TVMAZE_TIMEOUT_MILLISECONDS = 5000;
export const OPEN_LIBRARY_PAUSE_MILLISECONDS = 1000;
export const OPEN_LIBRARY_IDENTIFIED_PAUSE_MILLISECONDS = 340;
export const OPEN_LIBRARY_TIMEOUT_MILLISECONDS = 8000;
export const IMAGE_TIMEOUT_MILLISECONDS = 10_000;
export const SEARCH_CACHE_MILLISECONDS = 600_000;
export const SEARCH_CACHE_CAPACITY = 200;

export interface CatalogSettings {
  readonly openLibraryContact: string | null;
  readonly fetch?: FetchFunction;
  readonly pause?: Pause;
  readonly now?: Now;
}

interface Transport {
  readonly fetch: FetchFunction;
  readonly pause: Pause;
  readonly now: Now;
}

function transportOf(settings: CatalogSettings): Transport {
  return {
    fetch: settings.fetch ?? ((url, init) => fetch(url, init)),
    pause: settings.pause ?? waitFor,
    now: settings.now ?? (() => Date.now()),
  };
}

export function openLibraryUserAgent(contact: string | null): string {
  return contact === null
    ? APPLICATION_USER_AGENT
    : `${APPLICATION_USER_AGENT} (${contact})`;
}

export function createSeriesCatalog(settings: CatalogSettings): SeriesCatalog {
  const transport = transportOf(settings);
  return new TvmazeClient(
    new CatalogHttp({
      ...transport,
      catalog: "tvmaze",
      serviceName: "TVmaze",
      pauseMilliseconds: TVMAZE_PAUSE_MILLISECONDS,
      timeoutMilliseconds: TVMAZE_TIMEOUT_MILLISECONDS,
      imageTimeoutMilliseconds: IMAGE_TIMEOUT_MILLISECONDS,
      userAgent: APPLICATION_USER_AGENT,
    }),
    TVMAZE_API_URL,
    new TimedCache(
      SEARCH_CACHE_MILLISECONDS,
      SEARCH_CACHE_CAPACITY,
      transport.now,
    ),
  );
}

export function createBookCatalog(settings: CatalogSettings): BookCatalog {
  const transport = transportOf(settings);
  return new OpenLibraryClient(
    new CatalogHttp({
      ...transport,
      catalog: "open_library",
      serviceName: "Open Library",
      pauseMilliseconds:
        settings.openLibraryContact === null
          ? OPEN_LIBRARY_PAUSE_MILLISECONDS
          : OPEN_LIBRARY_IDENTIFIED_PAUSE_MILLISECONDS,
      timeoutMilliseconds: OPEN_LIBRARY_TIMEOUT_MILLISECONDS,
      imageTimeoutMilliseconds: IMAGE_TIMEOUT_MILLISECONDS,
      userAgent: openLibraryUserAgent(settings.openLibraryContact),
    }),
    { api: OPEN_LIBRARY_API_URL, covers: OPEN_LIBRARY_COVERS_URL },
    new TimedCache(
      SEARCH_CACHE_MILLISECONDS,
      SEARCH_CACHE_CAPACITY,
      transport.now,
    ),
  );
}
