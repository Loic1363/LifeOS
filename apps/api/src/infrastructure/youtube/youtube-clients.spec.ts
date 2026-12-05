import { describe, expect, it } from "vitest";
import {
  FakeCatalogServer,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import type {
  VideoLookup,
  VideoMetadataSources,
} from "../../application/learning/video-metadata.js";
import {
  YOUTUBE_DATA_URL,
  YOUTUBE_OEMBED_URL,
  YOUTUBE_TIMEOUT_MILLISECONDS,
  createVideoSources,
} from "./create-video-sources.js";
import { API_KEY_HEADER, videosUrl } from "./youtube-data-client.js";
import { oembedUrl } from "./youtube-oembed-client.js";

const YOUTUBE_ID = "aB3_dE-9xYz";
const API_KEY = "fake-youtube-key-for-the-tests";
const DATA_URL = videosUrl(YOUTUBE_DATA_URL, YOUTUBE_ID);
const OEMBED_URL = oembedUrl(YOUTUBE_OEMBED_URL, YOUTUBE_ID);

const VIDEO_ITEM = {
  kind: "youtube#video",
  id: YOUTUBE_ID,
  snippet: {
    publishedAt: "2026-05-02T16:00:00Z",
    channelId: "UCtidewaternotes000000001",
    title: "Why harbours silt up",
    description: "A long description.",
    thumbnails: {
      default: { url: "https://i.ytimg.com/vi/aB3_dE-9xYz/default.jpg" },
      medium: { url: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg" },
      high: { url: "https://i.ytimg.com/vi/aB3_dE-9xYz/hqdefault.jpg" },
    },
    channelTitle: "Tidewater Notes",
  },
  contentDetails: { duration: "PT12M34S", dimension: "2d" },
};

const OEMBED_ANSWER = {
  title: "Why harbours silt up",
  author_name: "Tidewater Notes",
  author_url: "https://www.youtube.com/@tidewaternotes",
  type: "video",
  thumbnail_url: "https://i.ytimg.com/vi/aB3_dE-9xYz/hqdefault.jpg",
  html: "<iframe></iframe>",
};

function googleError(status: number, reason: string, message: string) {
  return jsonReply(
    {
      error: {
        code: status,
        message,
        errors: [{ message, domain: "youtube.quota", reason }],
      },
    },
    status,
  );
}

function setUp(youtubeApiKey: string | null = API_KEY) {
  const youtube = new FakeCatalogServer();
  const sources = createVideoSources({ youtubeApiKey, fetch: youtube.fetch });
  return { youtube, sources };
}

function keyedAnswer(sources: VideoMetadataSources): Promise<VideoLookup> {
  if (sources.keyed === null) {
    throw new Error("The keyed source is missing");
  }
  return sources.keyed.describe(YOUTUBE_ID);
}

describe("the YouTube Data API client", () => {
  it("exists only with a key", () => {
    expect(setUp(null).sources.keyed).toBeNull();
    expect(setUp().sources.keyed).not.toBeNull();
  });

  it("asks videos.list for the snippet and the content details, the key in a header and never in the address", async () => {
    const { youtube, sources } = setUp();
    youtube.on(DATA_URL, jsonReply({ items: [VIDEO_ITEM] }));

    await keyedAnswer(sources);

    expect(DATA_URL).toBe(
      "https://www.googleapis.com/youtube/v3/videos?part=snippet%2CcontentDetails&id=aB3_dE-9xYz",
    );
    expect(youtube.requestedUrls()).toEqual([DATA_URL]);
    expect(youtube.requests[0]?.headers[API_KEY_HEADER.toLowerCase()]).toBe(
      API_KEY,
    );
    expect(youtube.requests[0]?.url).not.toContain(API_KEY);
    expect(youtube.requests[0]?.method).toBe("GET");
  });

  it("reads the title, the channel with its identifier, the duration and the 16:9 thumbnail", async () => {
    const { youtube, sources } = setUp();
    youtube.on(DATA_URL, jsonReply({ items: [VIDEO_ITEM] }));

    expect(await keyedAnswer(sources)).toEqual({
      kind: "found",
      video: {
        title: "Why harbours silt up",
        channel: "Tidewater Notes",
        channelId: "UCtidewaternotes000000001",
        durationSeconds: 754,
        thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
      },
    });
  });

  it("gives no duration for a live video, and falls back on another thumbnail size", async () => {
    const { youtube, sources } = setUp();
    youtube.on(
      DATA_URL,
      jsonReply({
        items: [
          {
            ...VIDEO_ITEM,
            snippet: {
              ...VIDEO_ITEM.snippet,
              thumbnails: { high: VIDEO_ITEM.snippet.thumbnails.high },
            },
            contentDetails: { duration: "P0D" },
          },
        ],
      }),
    );

    expect(await keyedAnswer(sources)).toMatchObject({
      kind: "found",
      video: {
        durationSeconds: null,
        thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/hqdefault.jpg",
      },
    });
  });

  it("does not know a video YouTube lists no item for", async () => {
    const { youtube, sources } = setUp();
    youtube.on(DATA_URL, jsonReply({ items: [] }));

    expect(await keyedAnswer(sources)).toEqual({ kind: "unknown" });
  });

  it.each([
    [400, "badRequest", "key_refused"],
    [401, "unauthorized", "key_refused"],
    [403, "forbidden", "key_refused"],
    [403, "accessNotConfigured", "key_refused"],
    [403, "quotaExceeded", "quota_used_up"],
    [403, "dailyLimitExceeded", "quota_used_up"],
    [403, "rateLimitExceeded", "quota_used_up"],
    [429, "rateLimitExceeded", "quota_used_up"],
    [500, "backendError", "unreachable"],
    [503, "backendError", "unreachable"],
    [418, "teapot", "unexpected_response"],
  ] as const)(
    "reads an answer %d (%s) as %s",
    async (status, reason, failure) => {
      const { youtube, sources } = setUp();
      youtube.on(
        DATA_URL,
        googleError(
          status,
          reason,
          "API key not valid. Please pass a valid API key.",
        ),
      );

      expect(await keyedAnswer(sources)).toEqual({
        kind: "unavailable",
        failure,
        detail: `answered ${String(status)} (${reason})`,
      });
    },
  );

  it("reads a refusal without a readable reason by its status alone", async () => {
    const { youtube, sources } = setUp();
    youtube.on(DATA_URL, textReply("<html>Forbidden</html>", 403));

    expect(await keyedAnswer(sources)).toEqual({
      kind: "unavailable",
      failure: "key_refused",
      detail: "answered 403",
    });
  });

  it("reports a time-out and a cut network as unreachable", async () => {
    const { youtube, sources } = setUp();
    youtube.on(DATA_URL, "timeout");

    expect(await keyedAnswer(sources)).toEqual({
      kind: "unavailable",
      failure: "unreachable",
      detail: `no answer within ${String(YOUTUBE_TIMEOUT_MILLISECONDS)} ms`,
    });

    youtube.networkCut = true;

    expect(await keyedAnswer(sources)).toEqual({
      kind: "unavailable",
      failure: "unreachable",
      detail: "could not be reached",
    });
  });

  it("reports an answer it cannot read", async () => {
    const { youtube, sources } = setUp();
    youtube.on(DATA_URL, textReply("not json"));

    expect(await keyedAnswer(sources)).toMatchObject({
      kind: "unavailable",
      failure: "unexpected_response",
    });

    youtube.on(DATA_URL, jsonReply({ items: [{ id: YOUTUBE_ID }] }));

    expect(await keyedAnswer(sources)).toMatchObject({
      kind: "unavailable",
      failure: "unexpected_response",
    });
  });

  it("never puts the key in what it reports, even when the failure quotes it", async () => {
    const quoting = [
      googleError(400, "badRequest", `The key ${API_KEY} is not valid.`),
      jsonReply({ error: { errors: [{ reason: API_KEY }] } }, 403),
      textReply(`key=${API_KEY}`, 500),
    ];
    for (const reply of quoting) {
      const { youtube, sources } = setUp();
      youtube.on(DATA_URL, reply);

      expect(JSON.stringify(await keyedAnswer(sources))).not.toContain(API_KEY);
    }
    const failing = createVideoSources({
      youtubeApiKey: API_KEY,
      fetch: () =>
        Promise.reject(new Error(`connect failed with header ${API_KEY}`)),
    });

    expect(
      JSON.stringify(await failing.keyed?.describe(YOUTUBE_ID)),
    ).not.toContain(API_KEY);
  });
});

describe("the YouTube oEmbed client", () => {
  it("asks the public endpoint for the watch page, without any key", async () => {
    const { youtube, sources } = setUp();
    youtube.on(OEMBED_URL, jsonReply(OEMBED_ANSWER));

    await sources.keyless.describe(YOUTUBE_ID);

    expect(OEMBED_URL).toBe(
      "https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DaB3_dE-9xYz&format=json",
    );
    expect(youtube.requestedUrls()).toEqual([OEMBED_URL]);
    expect(
      youtube.requests[0]?.headers[API_KEY_HEADER.toLowerCase()],
    ).toBeUndefined();
    expect(JSON.stringify(youtube.requests[0])).not.toContain(API_KEY);
  });

  it("reads the title, the channel and the thumbnail, and never a duration", async () => {
    const { youtube, sources } = setUp();
    youtube.on(OEMBED_URL, jsonReply(OEMBED_ANSWER));

    expect(await sources.keyless.describe(YOUTUBE_ID)).toEqual({
      kind: "found",
      video: {
        title: "Why harbours silt up",
        channel: "Tidewater Notes",
        channelId: null,
        durationSeconds: null,
        thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/hqdefault.jpg",
      },
    });
  });

  it.each([404, 400])("does not know a video answered %d", async (status) => {
    const { youtube, sources } = setUp();
    youtube.on(OEMBED_URL, textReply("Not Found", status));

    expect(await sources.keyless.describe(YOUTUBE_ID)).toEqual({
      kind: "unknown",
    });
  });

  it.each([401, 403])(
    "reads an answer %d as details withheld",
    async (status) => {
      const { youtube, sources } = setUp();
      youtube.on(OEMBED_URL, textReply("Unauthorized", status));

      expect(await sources.keyless.describe(YOUTUBE_ID)).toEqual({
        kind: "unavailable",
        failure: "withheld",
        detail: `answered ${String(status)}`,
      });
    },
  );

  it("reports a server error, a time-out and a cut network as unreachable", async () => {
    const { youtube, sources } = setUp();
    youtube.on(OEMBED_URL, textReply("Bad gateway", 502));

    expect(await sources.keyless.describe(YOUTUBE_ID)).toMatchObject({
      failure: "unreachable",
      detail: "answered 502",
    });

    youtube.on(OEMBED_URL, "timeout");

    expect(await sources.keyless.describe(YOUTUBE_ID)).toMatchObject({
      failure: "unreachable",
      detail: `no answer within ${String(YOUTUBE_TIMEOUT_MILLISECONDS)} ms`,
    });

    youtube.networkCut = true;

    expect(await sources.keyless.describe(YOUTUBE_ID)).toMatchObject({
      failure: "unreachable",
      detail: "could not be reached",
    });
  });

  it("reports an answer it cannot read", async () => {
    const { youtube, sources } = setUp();
    youtube.on(OEMBED_URL, jsonReply({ type: "video" }));

    expect(await sources.keyless.describe(YOUTUBE_ID)).toMatchObject({
      kind: "unavailable",
      failure: "unexpected_response",
    });
  });
});
