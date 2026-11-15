import {
  type CatalogFailure,
  type CatalogName,
  CatalogUnavailableError,
} from "../../application/learning/catalogs.js";
import type { CoverImage } from "../../application/learning/cover-image.js";

export type FetchFunction = (
  url: string,
  init: RequestInit,
) => Promise<Response>;

export type Pause = (milliseconds: number) => Promise<void>;

export type Now = () => number;

export interface CatalogHttpOptions {
  readonly catalog: CatalogName;
  readonly serviceName: string;
  readonly fetch: FetchFunction;
  readonly pause: Pause;
  readonly now: Now;
  readonly pauseMilliseconds: number;
  readonly timeoutMilliseconds: number;
  readonly imageTimeoutMilliseconds: number;
  readonly userAgent: string;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface FileRequest {
  readonly accept: string;
  readonly mediaTypes: RegExp;
  readonly maxBytes: number;
}

export const IMAGE_MAX_BYTES = 2_000_000;

const HTTP_OK_FIRST = 200;
const HTTP_OK_LAST = 299;
const HTTP_NOT_FOUND = 404;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_ALLOWANCE_USED_UP = 456;
const HTTP_SERVER_ERROR_FIRST = 500;
const JSON_MEDIA_TYPE = "application/json";
const IMAGE_REQUEST: FileRequest = {
  accept: "image/*",
  mediaTypes: /^image\/(jpeg|png|webp|gif)$/,
  maxBytes: IMAGE_MAX_BYTES,
};

interface Sending {
  readonly method: "GET" | "POST";
  readonly accept: string;
  readonly timeoutMilliseconds: number;
  readonly body?: string;
}

export const NOT_IN_CATALOG = Symbol("NotInCatalog");

export function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function isSuccess(status: number): boolean {
  return status >= HTTP_OK_FIRST && status <= HTTP_OK_LAST;
}

function mediaTypeOf(response: Response): string {
  const [mediaType = ""] = (response.headers.get("content-type") ?? "").split(
    ";",
  );
  return mediaType.trim().toLowerCase();
}

export class CatalogHttp {
  private queue: Promise<unknown> = Promise.resolve();
  private lastSentAt: number | null = null;

  constructor(private readonly options: CatalogHttpOptions) {}

  getJson(url: string, request: string): Promise<unknown> {
    return this.inTurn(() => this.readJson(url, request));
  }

  postJson(url: string, body: unknown, request: string): Promise<unknown> {
    return this.inTurn(() => this.readJson(url, request, JSON.stringify(body)));
  }

  getText(
    url: string,
    request: string,
  ): Promise<string | typeof NOT_IN_CATALOG> {
    return this.inTurn(() => this.readText(url, request));
  }

  getImage(url: string): Promise<CoverImage | null> {
    return this.getFile(url, IMAGE_REQUEST);
  }

  async getFile(url: string, file: FileRequest): Promise<CoverImage | null> {
    try {
      const response = await this.send(url, {
        method: "GET",
        accept: file.accept,
        timeoutMilliseconds: this.options.imageTimeoutMilliseconds,
      });
      const mediaType = mediaTypeOf(response);
      if (!isSuccess(response.status) || !file.mediaTypes.test(mediaType)) {
        return null;
      }
      const content = new Uint8Array(await response.arrayBuffer());
      return content.length === 0 || content.length > file.maxBytes
        ? null
        : { mediaType, content };
    } catch {
      return null;
    }
  }

  private inTurn<Answer>(read: () => Promise<Answer>): Promise<Answer> {
    const sent = this.queue.then(async () => {
      await this.waitForTurn();
      this.lastSentAt = this.options.now();
      return read();
    });
    this.queue = sent.catch(() => undefined);
    return sent;
  }

  private async waitForTurn(): Promise<void> {
    if (this.lastSentAt === null) {
      return;
    }
    const remaining =
      this.lastSentAt + this.options.pauseMilliseconds - this.options.now();
    if (remaining > 0) {
      await this.options.pause(remaining);
    }
  }

  private async readJson(
    url: string,
    request: string,
    body?: string,
  ): Promise<unknown> {
    const text = await this.readText(url, request, body);
    if (text === NOT_IN_CATALOG) {
      return NOT_IN_CATALOG;
    }
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw this.failure(
        "unexpected_response",
        `${this.options.serviceName} answered the ${request} request with an unreadable body`,
      );
    }
  }

  private async readText(
    url: string,
    request: string,
    body?: string,
  ): Promise<string | typeof NOT_IN_CATALOG> {
    const reply = await this.reply(url, request, body);
    if (reply.status === HTTP_NOT_FOUND) {
      return NOT_IN_CATALOG;
    }
    if (!isSuccess(reply.status)) {
      throw this.failure(
        this.failureOf(reply.status),
        `${this.options.serviceName} answered ${String(reply.status)} to the ${request} request`,
      );
    }
    return reply.body;
  }

  private async reply(
    url: string,
    request: string,
    body?: string,
  ): Promise<{ status: number; body: string }> {
    try {
      const response = await this.send(url, {
        method: body === undefined ? "GET" : "POST",
        accept: JSON_MEDIA_TYPE,
        timeoutMilliseconds: this.options.timeoutMilliseconds,
        ...(body === undefined ? {} : { body }),
      });
      return { status: response.status, body: await response.text() };
    } catch {
      throw this.failure(
        "unreachable",
        `${this.options.serviceName} could not be reached for the ${request} request`,
      );
    }
  }

  private send(url: string, sending: Sending): Promise<Response> {
    return this.options.fetch(url, {
      method: sending.method,
      headers: {
        Accept: sending.accept,
        "User-Agent": this.options.userAgent,
        ...this.options.headers,
        ...(sending.body === undefined
          ? {}
          : { "Content-Type": JSON_MEDIA_TYPE }),
      },
      ...(sending.body === undefined ? {} : { body: sending.body }),
      signal: AbortSignal.timeout(sending.timeoutMilliseconds),
    });
  }

  private failureOf(status: number): CatalogFailure {
    if (status === HTTP_ALLOWANCE_USED_UP) {
      return "allowance_used_up";
    }
    if (status === HTTP_TOO_MANY_REQUESTS) {
      return "rate_limited";
    }
    return status >= HTTP_SERVER_ERROR_FIRST
      ? "unreachable"
      : "unexpected_response";
  }

  private failure(
    failure: CatalogFailure,
    message: string,
  ): CatalogUnavailableError {
    return new CatalogUnavailableError(this.options.catalog, failure, message);
  }
}
