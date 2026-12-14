import {
  type RoadFailure,
  type RoadRead,
  readFailure,
} from "../../application/road/road-source.js";
import type { FetchFunction } from "../catalogs/catalog-http.js";

export type DawarichAnswer =
  | {
      readonly kind: "answered";
      readonly status: number;
      readonly body: unknown;
      readonly totalPages: number | null;
    }
  | {
      readonly kind: "silent";
      readonly failure: RoadFailure;
      readonly detail: string;
    };

export interface DawarichRequest {
  readonly fetch: FetchFunction;
  readonly url: string;
  readonly apiKey: string;
  readonly timeoutMilliseconds: number;
}

export const UNREADABLE_BODY = Symbol("UnreadableBody");
export const AUTHORIZATION_HEADER = "Authorization";
export const TOTAL_PAGES_HEADER = "X-Total-Pages";

const TIMEOUT_ERROR = "TimeoutError";
const JSON_MEDIA_TYPE = "application/json";
const HTTP_OK_FIRST = 200;
const HTTP_OK_LAST = 299;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_SERVER_ERROR_FIRST = 500;
const PAGE_COUNT = /^\d{1,6}$/;

export function isSuccess(status: number): boolean {
  return status >= HTTP_OK_FIRST && status <= HTTP_OK_LAST;
}

export function refusalOf(status: number): RoadRead<never> {
  const detail = `answered ${String(status)}`;
  if (status === HTTP_UNAUTHORIZED) {
    return readFailure("key_refused", detail);
  }
  if (status === HTTP_FORBIDDEN) {
    return readFailure("refused", detail);
  }
  return readFailure(
    status >= HTTP_SERVER_ERROR_FIRST ? "server_error" : "unexpected_response",
    detail,
  );
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return UNREADABLE_BODY;
  }
}

function totalPagesOf(headers: Headers): number | null {
  const text = headers.get(TOTAL_PAGES_HEADER)?.trim() ?? "";
  return PAGE_COUNT.test(text) ? Number(text) : null;
}

export async function askDawarich(
  request: DawarichRequest,
): Promise<DawarichAnswer> {
  try {
    const response = await request.fetch(request.url, {
      method: "GET",
      headers: {
        Accept: JSON_MEDIA_TYPE,
        [AUTHORIZATION_HEADER]: `Bearer ${request.apiKey}`,
      },
      signal: AbortSignal.timeout(request.timeoutMilliseconds),
    });
    return {
      kind: "answered",
      status: response.status,
      body: parsed(await response.text()),
      totalPages: totalPagesOf(response.headers),
    };
  } catch (error) {
    return error instanceof Error && error.name === TIMEOUT_ERROR
      ? {
          kind: "silent",
          failure: "timed_out",
          detail: `no answer within ${String(request.timeoutMilliseconds)} ms`,
        }
      : {
          kind: "silent",
          failure: "unreachable",
          detail: "could not be reached",
        };
  }
}
