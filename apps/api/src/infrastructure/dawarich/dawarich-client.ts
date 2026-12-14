import {
  type RoadRead,
  type RoadSource,
  type RoadSourceName,
  readFailure,
  readValue,
} from "../../application/road/road-source.js";
import type { Drive } from "../../domain/road/drives.js";
import type { InstantRange } from "../../domain/road/road-periods.js";
import type { RoadVisit } from "../../domain/road/road-stops.js";
import type { RoadYearStats } from "../../domain/road/road-year.js";
import type { RoadPosition } from "../../domain/road/track-lines.js";
import type { FetchFunction } from "../catalogs/catalog-http.js";
import {
  type DawarichAnswer,
  UNREADABLE_BODY,
  askDawarich,
  isSuccess,
  refusalOf,
} from "./dawarich-http.js";
import {
  readDrives,
  readPositions,
  readVisits,
  readYearStats,
} from "./dawarich-readers.js";

export const DAWARICH_TIMEOUT_MILLISECONDS = 8000;
export const TRACKS_PER_PAGE = 500;
export const POINTS_PER_PAGE = 10_000;
export const PAGES_MAX = 10;

const MILLISECONDS_PER_SECOND = 1000;

export interface DawarichSettings {
  readonly fetch: FetchFunction;
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly timeoutMilliseconds: number;
}

function secondText(instant: Date): string {
  return instant.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function lastSecondOf(range: InstantRange): Date {
  return new Date(range.end.getTime() - MILLISECONDS_PER_SECOND);
}

function unixSeconds(instant: Date): string {
  return String(Math.floor(instant.getTime() / MILLISECONDS_PER_SECOND));
}

function addressOf(
  baseUrl: string,
  path: string,
  query: Readonly<Record<string, string>> = {},
): string {
  const text = new URLSearchParams(query).toString();
  return `${baseUrl}${path}${text === "" ? "" : `?${text}`}`;
}

export function tracksUrl(
  baseUrl: string,
  range: InstantRange,
  page: number,
): string {
  return addressOf(baseUrl, "/api/v1/tracks", {
    start_at: secondText(range.start),
    end_at: secondText(lastSecondOf(range)),
    per_page: String(TRACKS_PER_PAGE),
    page: String(page),
  });
}

export function pointsUrl(
  baseUrl: string,
  range: InstantRange,
  page: number,
): string {
  return addressOf(baseUrl, "/api/v1/points", {
    start_at: unixSeconds(range.start),
    end_at: unixSeconds(lastSecondOf(range)),
    per_page: String(POINTS_PER_PAGE),
    order: "asc",
    page: String(page),
  });
}

export function visitsUrl(baseUrl: string, range: InstantRange): string {
  return addressOf(baseUrl, "/api/v1/visits", {
    start_at: secondText(range.start),
    end_at: secondText(lastSecondOf(range)),
  });
}

export function statsUrl(baseUrl: string): string {
  return addressOf(baseUrl, "/api/v1/stats");
}

function contentOf<T>(
  answer: DawarichAnswer,
  read: (body: unknown) => T | null,
): RoadRead<T> {
  if (answer.kind === "silent") {
    return readFailure(answer.failure, answer.detail);
  }
  if (!isSuccess(answer.status)) {
    return refusalOf(answer.status);
  }
  const content = answer.body === UNREADABLE_BODY ? null : read(answer.body);
  return content === null
    ? readFailure("unexpected_response", "answered an unreadable body")
    : readValue(content);
}

export class DawarichClient implements RoadSource {
  readonly name: RoadSourceName = "dawarich";

  constructor(private readonly settings: DawarichSettings) {}

  drives(range: InstantRange): Promise<RoadRead<readonly Drive[]>> {
    return this.allPages(
      (page) => tracksUrl(this.settings.baseUrl, range, page),
      readDrives,
    );
  }

  positions(range: InstantRange): Promise<RoadRead<readonly RoadPosition[]>> {
    return this.allPages(
      (page) => pointsUrl(this.settings.baseUrl, range, page),
      readPositions,
    );
  }

  async visits(range: InstantRange): Promise<RoadRead<readonly RoadVisit[]>> {
    return contentOf(
      await this.ask(visitsUrl(this.settings.baseUrl, range)),
      readVisits,
    );
  }

  async yearStats(): Promise<RoadRead<readonly RoadYearStats[]>> {
    return contentOf(
      await this.ask(statsUrl(this.settings.baseUrl)),
      readYearStats,
    );
  }

  private ask(url: string): Promise<DawarichAnswer> {
    return askDawarich({
      fetch: this.settings.fetch,
      url,
      apiKey: this.settings.apiKey,
      timeoutMilliseconds: this.settings.timeoutMilliseconds,
    });
  }

  private async allPages<T>(
    urlOf: (page: number) => string,
    read: (body: unknown) => readonly T[] | null,
  ): Promise<RoadRead<readonly T[]>> {
    const items: T[] = [];
    for (let page = 1; ; page += 1) {
      const answer = await this.ask(urlOf(page));
      const content = contentOf(answer, read);
      if (content.kind === "failed") {
        return content;
      }
      items.push(...content.value);
      const totalPages =
        answer.kind === "answered" ? (answer.totalPages ?? 1) : 1;
      if (page >= totalPages) {
        return readValue(items);
      }
      if (page >= PAGES_MAX) {
        return readFailure(
          "unexpected_response",
          `answered more than ${String(PAGES_MAX)} pages`,
        );
      }
    }
  }
}
