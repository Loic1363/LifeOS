import {
  type GarminSource,
  GarminSourceError,
} from "../../application/garmin/garmin-source.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import { type DateRange, chunkRange } from "../../domain/garmin/sync-range.js";
import {
  type GarminHttp,
  failureOf,
  isUnauthorized,
  succeeded,
} from "./garmin-http.js";
import {
  activityIdOf,
  activityNeedsDetail,
  toActivity,
  toDailySummary,
  toSleep,
  withActivityDetail,
} from "./garmin-mapping.js";
import type { GarminTokenSource } from "./garmin-token-source.js";
import { type JsonObject, asObject, objectsOf } from "./json-reader.js";

export const DAILY_SUMMARY_CHUNK_DAYS = 365;
export const SLEEP_CHUNK_DAYS = 31;
export const ACTIVITY_PAGE_SIZE = 100;
export const ACTIVITY_PAGE_LIMIT = 100;

const HTTP_NO_CONTENT = 204;

function present<Item>(items: readonly (Item | null)[]): readonly Item[] {
  return items.filter((item): item is Item => item !== null);
}

function query(parameters: Readonly<Record<string, string>>): string {
  return new URLSearchParams(parameters).toString();
}

function rangeParameters(range: DateRange): Record<string, string> {
  return {
    startDate: formatCalendarDate(range.from),
    endDate: formatCalendarDate(range.to),
  };
}

function unexpected(request: string): GarminSourceError {
  return new GarminSourceError(
    "unexpected_response",
    `Garmin answered the ${request} request with an unexpected body`,
  );
}

function requireArray(body: unknown, request: string): readonly JsonObject[] {
  if (body === null) {
    return [];
  }
  if (!Array.isArray(body)) {
    throw unexpected(request);
  }
  return objectsOf(body);
}

export class GarminPersonalApiClient implements GarminSource {
  constructor(
    private readonly http: GarminHttp,
    private readonly tokens: GarminTokenSource,
  ) {}

  isConfigured(): boolean {
    return true;
  }

  requestsMade(): number {
    return this.http.requestsMade();
  }

  async *dailySummaries(
    range: DateRange,
  ): AsyncIterable<readonly GarminDailySummary[]> {
    const request = "daily summaries";
    for (const chunk of chunkRange(range, DAILY_SUMMARY_CHUNK_DAYS)) {
      const body = await this.getJson(
        `/usersummary-service/v2/dailysummaries?${query(rangeParameters(chunk))}`,
        request,
      );
      if (body === null) {
        yield [];
        continue;
      }
      const data = asObject(body)?.["data"];
      yield present(requireArray(data ?? null, request).map(toDailySummary));
    }
  }

  async *sleeps(range: DateRange): AsyncIterable<readonly GarminSleep[]> {
    const request = "sleep summaries";
    for (const chunk of chunkRange(range, SLEEP_CHUNK_DAYS)) {
      const body = await this.getJson(
        `/sleep-service/sleep/dailySleepSummariesByDate?${query(rangeParameters(chunk))}`,
        request,
      );
      yield present(requireArray(body, request).map(toSleep));
    }
  }

  async *activities(
    range: DateRange,
  ): AsyncIterable<readonly GarminActivity[]> {
    const request = "activity search";
    for (let page = 0; page < ACTIVITY_PAGE_LIMIT; page += 1) {
      const body = await this.getJson(
        `/activitylist-service/activities/search/activities?${query({
          start: String(page * ACTIVITY_PAGE_SIZE),
          limit: String(ACTIVITY_PAGE_SIZE),
          sortOrder: "asc",
          ...rangeParameters(range),
        })}`,
        request,
      );
      const items = requireArray(body, request);
      const completed: JsonObject[] = [];
      for (const item of items) {
        completed.push(await this.completed(item));
      }
      yield present(completed.map(toActivity));
      if (items.length < ACTIVITY_PAGE_SIZE) {
        return;
      }
    }
  }

  private async completed(item: JsonObject): Promise<JsonObject> {
    const activityId = activityIdOf(item);
    if (activityId === null || !activityNeedsDetail(item)) {
      return item;
    }
    const request = "activity detail";
    const detail = asObject(
      await this.getJson(
        `/activity-service/activity/${String(activityId)}`,
        request,
      ),
    );
    if (detail === null) {
      throw unexpected(request);
    }
    return withActivityDetail(item, detail);
  }

  private async getJson(path: string, request: string): Promise<unknown> {
    let reply = await this.authorizedGet(path, request);
    if (isUnauthorized(reply)) {
      this.tokens.forget();
      reply = await this.authorizedGet(path, request);
    }
    if (!succeeded(reply)) {
      throw failureOf(reply, request);
    }
    if (reply.status === HTTP_NO_CONTENT || reply.body.trim() === "") {
      return null;
    }
    try {
      return JSON.parse(reply.body) as unknown;
    } catch {
      throw unexpected(request);
    }
  }

  private async authorizedGet(path: string, request: string) {
    const token = await this.tokens.accessToken();
    return this.http.send(
      path,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      },
      request,
    );
  }
}
