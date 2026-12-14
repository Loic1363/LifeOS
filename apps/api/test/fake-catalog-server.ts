import { readFileSync } from "node:fs";
import type { FetchFunction } from "../src/infrastructure/catalogs/catalog-http.js";

export interface CatalogReply {
  readonly status: number;
  readonly body: string | Uint8Array;
  readonly contentType: string;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface CatalogRequest {
  readonly url: string;
  readonly userAgent: string | null;
  readonly accept: string | null;
  readonly method: string;
  readonly authorization: string | null;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string | null;
}

type Route = CatalogReply | "timeout";

interface PrefixRoute {
  readonly prefix: string;
  readonly answer: (url: string) => Route;
}

export function catalogFixture(name: string): unknown {
  return JSON.parse(
    readFileSync(new URL(`./catalog-fixtures/${name}.json`, import.meta.url), {
      encoding: "utf8",
    }),
  ) as unknown;
}

export function dictionaryFixtureText(fileName: string): string {
  return readFileSync(
    new URL(`./dictionary-fixtures/${fileName}`, import.meta.url),
    { encoding: "utf8" },
  );
}

export function dictionaryFixture(name: string): unknown {
  return JSON.parse(dictionaryFixtureText(`${name}.json`)) as unknown;
}

export function jsonReply(body: unknown, status = 200): CatalogReply {
  return {
    status,
    body: JSON.stringify(body),
    contentType: "application/json; charset=UTF-8",
  };
}

export function textReply(body: string, status = 200): CatalogReply {
  return { status, body, contentType: "text/html" };
}

export function jsonLinesReply(body: string): CatalogReply {
  return { status: 200, body, contentType: "application/octet-stream" };
}

export function audioReply(content: Uint8Array): CatalogReply {
  return { status: 200, body: content, contentType: "audio/mpeg" };
}

export function imageReply(
  content: Uint8Array,
  contentType = "image/jpeg",
): CatalogReply {
  return { status: 200, body: content, contentType };
}

export class FakeCatalogServer {
  readonly requests: CatalogRequest[] = [];
  networkCut = false;
  private readonly routes = new Map<string, Route>();
  private readonly prefixRoutes: PrefixRoute[] = [];

  on(url: string, route: Route): this {
    this.routes.set(url, route);
    return this;
  }

  onUrlsStarting(prefix: string, answer: (url: string) => Route): this {
    this.prefixRoutes.unshift({ prefix, answer });
    return this;
  }

  requestedUrls(): readonly string[] {
    return this.requests.map((request) => request.url);
  }

  readonly fetch: FetchFunction = (url, init) => {
    const headers = new Headers(init.headers);
    this.requests.push({
      url,
      userAgent: headers.get("user-agent"),
      accept: headers.get("accept"),
      method: init.method ?? "GET",
      authorization: headers.get("authorization"),
      headers: Object.fromEntries(headers.entries()),
      body: typeof init.body === "string" ? init.body : null,
    });
    const route =
      this.routes.get(url) ??
      this.prefixRoutes
        .find((candidate) => url.startsWith(candidate.prefix))
        ?.answer(url);
    if (this.networkCut || route === undefined) {
      return Promise.reject(new TypeError("fetch failed"));
    }
    if (route === "timeout") {
      return Promise.reject(
        new DOMException("The operation timed out", "TimeoutError"),
      );
    }
    return Promise.resolve(
      new Response(route.body, {
        status: route.status,
        headers: { ...route.headers, "content-type": route.contentType },
      }),
    );
  };
}
