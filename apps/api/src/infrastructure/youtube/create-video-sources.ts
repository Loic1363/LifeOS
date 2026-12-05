import type { VideoMetadataSources } from "../../application/learning/video-metadata.js";
import type { FetchFunction } from "../catalogs/catalog-http.js";
import { YoutubeDataClient } from "./youtube-data-client.js";
import { YoutubeOembedClient } from "./youtube-oembed-client.js";

export const YOUTUBE_DATA_URL = "https://www.googleapis.com";
export const YOUTUBE_OEMBED_URL = "https://www.youtube.com";
export const YOUTUBE_TIMEOUT_MILLISECONDS = 5000;

export interface VideoSourceSettings {
  readonly youtubeApiKey: string | null;
  readonly fetch?: FetchFunction;
}

export function createVideoSources(
  settings: VideoSourceSettings,
): VideoMetadataSources {
  const send: FetchFunction =
    settings.fetch ?? ((url, init) => fetch(url, init));
  return {
    keyed:
      settings.youtubeApiKey === null
        ? null
        : new YoutubeDataClient({
            fetch: send,
            baseUrl: YOUTUBE_DATA_URL,
            apiKey: settings.youtubeApiKey,
            timeoutMilliseconds: YOUTUBE_TIMEOUT_MILLISECONDS,
          }),
    keyless: new YoutubeOembedClient({
      fetch: send,
      baseUrl: YOUTUBE_OEMBED_URL,
      timeoutMilliseconds: YOUTUBE_TIMEOUT_MILLISECONDS,
    }),
  };
}
