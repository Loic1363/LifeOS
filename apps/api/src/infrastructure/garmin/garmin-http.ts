import { GarminSourceError } from "../../application/garmin/garmin-source.js";

export type FetchFunction = (
  url: string,
  init: RequestInit,
) => Promise<Response>;

export type Pause = (milliseconds: number) => Promise<void>;

export interface GarminHttpOptions {
  readonly baseUrl: string;
  readonly fetch: FetchFunction;
  readonly pause: Pause;
  readonly pauseMilliseconds: number;
  readonly timeoutMilliseconds: number;
}

export interface GarminReply {
  readonly status: number;
  readonly body: string;
}

const HTTP_OK_FIRST = 200;
const HTTP_OK_LAST = 299;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR_FIRST = 500;

export function succeeded(reply: GarminReply): boolean {
  return reply.status >= HTTP_OK_FIRST && reply.status <= HTTP_OK_LAST;
}

export function isUnauthorized(reply: GarminReply): boolean {
  return reply.status === HTTP_UNAUTHORIZED;
}

export function failureOf(
  reply: GarminReply,
  request: string,
): GarminSourceError {
  const answered = `Garmin answered ${String(reply.status)} to the ${request} request`;
  if (reply.status === HTTP_UNAUTHORIZED || reply.status === HTTP_FORBIDDEN) {
    return new GarminSourceError("key_rejected", answered);
  }
  if (reply.status === HTTP_TOO_MANY_REQUESTS) {
    return new GarminSourceError("rate_limited", answered);
  }
  if (reply.status >= HTTP_SERVER_ERROR_FIRST) {
    return new GarminSourceError("garmin_unavailable", answered);
  }
  return new GarminSourceError("unexpected_response", answered);
}

export function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export class GarminHttp {
  private requests = 0;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly options: GarminHttpOptions) {}

  requestsMade(): number {
    return this.requests;
  }

  send(path: string, init: RequestInit, request: string): Promise<GarminReply> {
    const sent = this.queue.then(() => this.sendNow(path, init, request));
    this.queue = sent.catch(() => undefined);
    return sent;
  }

  private async sendNow(
    path: string,
    init: RequestInit,
    request: string,
  ): Promise<GarminReply> {
    if (this.requests > 0) {
      await this.options.pause(this.options.pauseMilliseconds);
    }
    this.requests += 1;
    try {
      const response = await this.options.fetch(
        `${this.options.baseUrl}${path}`,
        {
          ...init,
          signal: AbortSignal.timeout(this.options.timeoutMilliseconds),
        },
      );
      return { status: response.status, body: await response.text() };
    } catch {
      throw new GarminSourceError(
        "garmin_unavailable",
        `Garmin could not be reached for the ${request} request`,
      );
    }
  }
}
