import {
  UNKNOWN_VIDEO,
  type VideoLookup,
  type VideoMetadataSource,
  found,
  unavailable,
} from "../../application/learning/video-metadata.js";
import { parseIsoDuration } from "../../domain/learning/video-duration.js";
import {
  VIDEO_CHANNEL_MAX_LENGTH,
  VIDEO_TITLE_MAX_LENGTH,
  YOUTUBE_CHANNEL_ID_PATTERN,
} from "../../domain/learning/video.js";
import type { FetchFunction } from "../catalogs/catalog-http.js";
import {
  type JsonObject,
  asObject,
  objectsOf,
  readString,
} from "../garmin/json-reader.js";
import {
  UNREADABLE_BODY,
  type YoutubeAnswer,
  askYoutube,
  isSuccess,
} from "./youtube-http.js";

export const API_KEY_HEADER = "X-Goog-Api-Key";
export const VIDEO_PARTS = "snippet,contentDetails";

const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR_FIRST = 500;
const QUOTA_REASONS = [
  "quotaExceeded",
  "dailyLimitExceeded",
  "rateLimitExceeded",
  "userRateLimitExceeded",
];
const REASON_WORD = /^[A-Za-z_]{1,60}$/;
const THUMBNAIL_SIZES = ["medium", "high", "default"];

export interface YoutubeDataSettings {
  readonly fetch: FetchFunction;
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly timeoutMilliseconds: number;
}

export function videosUrl(baseUrl: string, youtubeId: string): string {
  const query = new URLSearchParams({ part: VIDEO_PARTS, id: youtubeId });
  return `${baseUrl}/youtube/v3/videos?${query.toString()}`;
}

function refusalReason(body: unknown): string | null {
  const error = asObject(asObject(body)?.["error"]);
  const [first] = error === null ? [] : objectsOf(error["errors"]);
  const reason = first === undefined ? null : readString(first, "reason");
  return reason !== null && REASON_WORD.test(reason) ? reason : null;
}

function refusal(status: number, body: unknown): VideoLookup {
  const reason = refusalReason(body);
  const detail = `answered ${String(status)}${reason === null ? "" : ` (${reason})`}`;
  if (
    status === HTTP_TOO_MANY_REQUESTS ||
    (status === HTTP_FORBIDDEN &&
      reason !== null &&
      QUOTA_REASONS.includes(reason))
  ) {
    return unavailable("quota_used_up", detail);
  }
  if (
    status === HTTP_BAD_REQUEST ||
    status === HTTP_UNAUTHORIZED ||
    status === HTTP_FORBIDDEN
  ) {
    return unavailable("key_refused", detail);
  }
  return unavailable(
    status >= HTTP_SERVER_ERROR_FIRST ? "unreachable" : "unexpected_response",
    detail,
  );
}

function thumbnailOf(snippet: JsonObject): string | null {
  for (const size of THUMBNAIL_SIZES) {
    const address = readString(snippet, "thumbnails", size, "url");
    if (address !== null) {
      return address;
    }
  }
  return null;
}

function channelIdOf(snippet: JsonObject): string | null {
  const channelId = readString(snippet, "channelId");
  return channelId !== null && YOUTUBE_CHANNEL_ID_PATTERN.test(channelId)
    ? channelId
    : null;
}

function described(item: JsonObject): VideoLookup {
  const snippet = asObject(item["snippet"]);
  const title = snippet === null ? null : readString(snippet, "title");
  const channel = snippet === null ? null : readString(snippet, "channelTitle");
  if (snippet === null || title === null || channel === null) {
    return unavailable("unexpected_response", "answered without a title");
  }
  const duration = readString(item, "contentDetails", "duration");
  return found({
    title: title.trim().slice(0, VIDEO_TITLE_MAX_LENGTH),
    channel: channel.trim().slice(0, VIDEO_CHANNEL_MAX_LENGTH),
    channelId: channelIdOf(snippet),
    durationSeconds: duration === null ? null : parseIsoDuration(duration),
    thumbnailUrl: thumbnailOf(snippet),
  });
}

function lookupOf(answer: YoutubeAnswer): VideoLookup {
  if (answer.kind === "silent") {
    return unavailable("unreachable", answer.detail);
  }
  if (!isSuccess(answer.status)) {
    return refusal(answer.status, answer.body);
  }
  const body = answer.body === UNREADABLE_BODY ? null : asObject(answer.body);
  if (body === null || !Array.isArray(body["items"])) {
    return unavailable("unexpected_response", "answered an unreadable body");
  }
  const [item] = objectsOf(body["items"]);
  return item === undefined ? UNKNOWN_VIDEO : described(item);
}

export class YoutubeDataClient implements VideoMetadataSource {
  constructor(private readonly settings: YoutubeDataSettings) {}

  async describe(youtubeId: string): Promise<VideoLookup> {
    return lookupOf(
      await askYoutube({
        fetch: this.settings.fetch,
        url: videosUrl(this.settings.baseUrl, youtubeId),
        headers: { [API_KEY_HEADER]: this.settings.apiKey },
        timeoutMilliseconds: this.settings.timeoutMilliseconds,
      }),
    );
  }
}
