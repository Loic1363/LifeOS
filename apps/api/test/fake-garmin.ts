import { readFileSync } from "node:fs";
import type { FetchFunction } from "../src/infrastructure/garmin/garmin-http.js";

export const FAKE_API_KEY = "fake-personal-api-key";
export const FAKE_BASE_URL = "https://garmin.invalid";

export interface FakeReply {
  readonly status: number;
  readonly body: unknown;
}

export interface FakeRequest {
  readonly method: string;
  readonly path: string;
  readonly authorization: string | null;
}

interface Route {
  readonly method: string;
  readonly pathPrefix: string;
  readonly replies: FakeReply[];
}

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_DAY = 86_400;

export function garminFixture(name: string): unknown {
  return JSON.parse(
    readFileSync(new URL(`./garmin-fixtures/${name}.json`, import.meta.url), {
      encoding: "utf8",
    }),
  ) as unknown;
}

function base64Url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function fakeJwt(expiresAt: Date, issuedAt?: Date): string {
  const expires = Math.floor(expiresAt.getTime() / MILLISECONDS_PER_SECOND);
  const issued =
    issuedAt === undefined
      ? expires - SECONDS_PER_DAY
      : Math.floor(issuedAt.getTime() / MILLISECONDS_PER_SECOND);
  return [
    base64Url({ alg: "none", typ: "JWT" }),
    base64Url({ exp: expires, iat: issued, scope: ["invented"] }),
    "c2lnbmF0dXJl",
  ].join(".");
}

export function json(body: unknown, status = 200): FakeReply {
  return { status, body };
}

export function status(code: number): FakeReply {
  return { status: code, body: "" };
}

export const TOKEN_PATH_PREFIX = "/personalapitoken-service/";
export const DAILY_SUMMARIES_PREFIX = "/usersummary-service/v2/dailysummaries";
export const SLEEP_PREFIX = "/sleep-service/sleep/dailySleepSummariesByDate";
export const ACTIVITY_SEARCH_PREFIX =
  "/activitylist-service/activities/search/activities";
export const ACTIVITY_DETAIL_PREFIX = "/activity-service/activity/";

export class FakeGarmin {
  readonly requests: FakeRequest[] = [];
  private readonly routes: Route[] = [];

  constructor(tokenExpiresAt = new Date("2030-01-01T00:00:00Z")) {
    this.routes.push({
      method: "POST",
      pathPrefix: TOKEN_PATH_PREFIX,
      replies: [json(fakeJwt(tokenExpiresAt))],
    });
  }

  onToken(...replies: FakeReply[]): this {
    return this.replace("POST", TOKEN_PATH_PREFIX, replies);
  }

  onGet(pathPrefix: string, ...replies: FakeReply[]): this {
    return this.replace("GET", pathPrefix, replies);
  }

  requestsTo(pathPrefix: string): readonly FakeRequest[] {
    return this.requests.filter((request) =>
      request.path.startsWith(pathPrefix),
    );
  }

  readonly fetch: FetchFunction = (url, init) => {
    const target = new URL(url);
    const method = init.method ?? "GET";
    const headers = new Headers(init.headers);
    const path = `${target.pathname}${target.search}`;
    this.requests.push({
      method,
      path,
      authorization: headers.get("Authorization"),
    });
    const route = this.routes.find(
      (candidate) =>
        candidate.method === method && path.startsWith(candidate.pathPrefix),
    );
    const reply =
      route === undefined
        ? status(404)
        : route.replies.length > 1
          ? (route.replies.shift() ?? status(500))
          : (route.replies[0] ?? status(500));
    const text =
      typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body);
    return Promise.resolve(
      new Response(reply.status === 204 ? null : text, {
        status: reply.status,
      }),
    );
  };

  private replace(
    method: string,
    pathPrefix: string,
    replies: FakeReply[],
  ): this {
    const index = this.routes.findIndex(
      (route) => route.method === method && route.pathPrefix === pathPrefix,
    );
    const route = { method, pathPrefix, replies: [...replies] };
    if (index === -1) {
      this.routes.push(route);
    } else {
      this.routes[index] = route;
    }
    return this;
  }
}

export function queryOf(request: FakeRequest | undefined): URLSearchParams {
  return new URL(request?.path ?? "/", FAKE_BASE_URL).searchParams;
}
