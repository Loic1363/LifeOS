import {
  UNKNOWN_VIDEO,
  type VideoLookup,
  type VideoMetadataSource,
  found,
  unavailable,
} from "../../application/learning/video-metadata.js";
import {
  VIDEO_CHANNEL_MAX_LENGTH,
  VIDEO_TITLE_MAX_LENGTH,
} from "../../domain/learning/video.js";
import { watchUrlOf } from "../../domain/learning/youtube-link.js";
import type { FetchFunction } from "../catalogs/catalog-http.js";
import { asObject, readString } from "../garmin/json-reader.js";
import {
  UNREADABLE_BODY,
  type YoutubeAnswer,
  askYoutube,
  isSuccess,
} from "./youtube-http.js";

const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR_FIRST = 500;
const HTTP_TOO_MANY_REQUESTS = 429;

export interface YoutubeOembedSettings {
  readonly fetch: FetchFunction;
  readonly baseUrl: string;
  readonly timeoutMilliseconds: number;
}

export function oembedUrl(baseUrl: string, youtubeId: string): string {
  const query = new URLSearchParams({
    url: watchUrlOf(youtubeId),
    format: "json",
  });
  return `${baseUrl}/oembed?${query.toString()}`;
}

function refusal(status: number): VideoLookup {
  const detail = `answered ${String(status)}`;
  if (status === HTTP_NOT_FOUND || status === HTTP_BAD_REQUEST) {
    return UNKNOWN_VIDEO;
  }
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) {
    return unavailable("withheld", detail);
  }
  return unavailable(
    status >= HTTP_SERVER_ERROR_FIRST || status === HTTP_TOO_MANY_REQUESTS
      ? "unreachable"
      : "unexpected_response",
    detail,
  );
}

function lookupOf(answer: YoutubeAnswer): VideoLookup {
  if (answer.kind === "silent") {
    return unavailable("unreachable", answer.detail);
  }
  if (!isSuccess(answer.status)) {
    return refusal(answer.status);
  }
  const body = answer.body === UNREADABLE_BODY ? null : asObject(answer.body);
  const title = body === null ? null : readString(body, "title");
  const channel = body === null ? null : readString(body, "author_name");
  if (body === null || title === null || channel === null) {
    return unavailable("unexpected_response", "answered an unreadable body");
  }
  return found({
    title: title.trim().slice(0, VIDEO_TITLE_MAX_LENGTH),
    channel: channel.trim().slice(0, VIDEO_CHANNEL_MAX_LENGTH),
    channelId: null,
    durationSeconds: null,
    thumbnailUrl: readString(body, "thumbnail_url"),
  });
}

export class YoutubeOembedClient implements VideoMetadataSource {
  constructor(private readonly settings: YoutubeOembedSettings) {}

  async describe(youtubeId: string): Promise<VideoLookup> {
    return lookupOf(
      await askYoutube({
        fetch: this.settings.fetch,
        url: oembedUrl(this.settings.baseUrl, youtubeId),
        headers: {},
        timeoutMilliseconds: this.settings.timeoutMilliseconds,
      }),
    );
  }
}
