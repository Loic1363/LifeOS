import type { FetchFunction } from "../catalogs/catalog-http.js";

export type YoutubeAnswer =
  | {
      readonly kind: "answered";
      readonly status: number;
      readonly body: unknown;
    }
  | { readonly kind: "silent"; readonly detail: string };

export interface YoutubeRequest {
  readonly fetch: FetchFunction;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly timeoutMilliseconds: number;
}

export const UNREADABLE_BODY = Symbol("UnreadableBody");

const TIMEOUT_ERROR = "TimeoutError";
const JSON_MEDIA_TYPE = "application/json";
const HTTP_OK_FIRST = 200;
const HTTP_OK_LAST = 299;

export function isSuccess(status: number): boolean {
  return status >= HTTP_OK_FIRST && status <= HTTP_OK_LAST;
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return UNREADABLE_BODY;
  }
}

function silenceOf(error: unknown, timeoutMilliseconds: number): string {
  return error instanceof Error && error.name === TIMEOUT_ERROR
    ? `no answer within ${String(timeoutMilliseconds)} ms`
    : "could not be reached";
}

export async function askYoutube(
  request: YoutubeRequest,
): Promise<YoutubeAnswer> {
  try {
    const response = await request.fetch(request.url, {
      method: "GET",
      headers: { Accept: JSON_MEDIA_TYPE, ...request.headers },
      signal: AbortSignal.timeout(request.timeoutMilliseconds),
    });
    return {
      kind: "answered",
      status: response.status,
      body: parsed(await response.text()),
    };
  } catch (error) {
    return {
      kind: "silent",
      detail: silenceOf(error, request.timeoutMilliseconds),
    };
  }
}
