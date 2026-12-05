import { describe, expect, it } from "vitest";
import { FakeVideoRepository } from "../../../test/fake-learning-repositories.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  KEYED_SERVICE,
  KEYLESS_SERVICE,
  PreviewVideo,
} from "./preview-video.js";
import {
  type DescribedVideo,
  UNKNOWN_VIDEO,
  type VideoLookup,
  type VideoMetadataSource,
  found,
  unavailable,
} from "./video-metadata.js";

const LINK = "https://www.youtube.com/watch?v=aB3_dE-9xYz&t=42s";
const YOUTUBE_ID = "aB3_dE-9xYz";
const DEFAULT_THUMBNAIL = "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg";

const FROM_DATA_API: DescribedVideo = {
  title: "Why harbours silt up",
  channel: "Tidewater Notes",
  channelId: "UCtidewaternotes000000001",
  durationSeconds: 754,
  thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
};

const FROM_OEMBED: DescribedVideo = {
  title: "Why harbours silt up",
  channel: "Tidewater Notes",
  channelId: null,
  durationSeconds: null,
  thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/hqdefault.jpg",
};

class ScriptedSource implements VideoMetadataSource {
  readonly asked: string[] = [];

  constructor(private readonly answer: VideoLookup) {}

  describe(youtubeId: string): Promise<VideoLookup> {
    this.asked.push(youtubeId);
    return Promise.resolve(this.answer);
  }
}

function setUp(keyed: VideoLookup | null, keyless: VideoLookup) {
  const sources = {
    keyed: keyed === null ? null : new ScriptedSource(keyed),
    keyless: new ScriptedSource(keyless),
  };
  const videos = new FakeVideoRepository();
  const warnings: string[] = [];
  const preview = new PreviewVideo(sources, videos, {
    warn: (message) => warnings.push(message),
  });
  return { sources, videos, warnings, preview };
}

describe("PreviewVideo", () => {
  it("shows what the YouTube Data API gives, duration included, without asking oEmbed", async () => {
    const { preview, sources, warnings } = setUp(
      found(FROM_DATA_API),
      found(FROM_OEMBED),
    );

    expect(await preview.execute(LINK)).toEqual({
      outcome: "preview",
      video: {
        youtubeId: YOUTUBE_ID,
        ...FROM_DATA_API,
        source: "youtube_data",
        gap: null,
        alreadyWatchedOn: null,
      },
    });
    expect(sources.keyed?.asked).toEqual([YOUTUBE_ID]);
    expect(sources.keyless.asked).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it("asks for the duration of a video the Data API gives without one, such as a live", async () => {
    const { preview, sources } = setUp(
      found({ ...FROM_DATA_API, durationSeconds: null }),
      found(FROM_OEMBED),
    );

    expect(await preview.execute(LINK)).toMatchObject({
      outcome: "preview",
      video: {
        title: FROM_DATA_API.title,
        channelId: FROM_DATA_API.channelId,
        durationSeconds: null,
        source: "youtube_data",
        gap: "no_duration",
      },
    });
    expect(sources.keyless.asked).toEqual([]);
  });

  it("falls back to oEmbed without a key, says why and asks for the duration", async () => {
    const { preview, sources, warnings } = setUp(null, found(FROM_OEMBED));

    expect(await preview.execute(LINK)).toEqual({
      outcome: "preview",
      video: {
        youtubeId: YOUTUBE_ID,
        title: FROM_OEMBED.title,
        channel: FROM_OEMBED.channel,
        channelId: null,
        durationSeconds: null,
        thumbnailUrl: FROM_OEMBED.thumbnailUrl,
        source: "oembed",
        gap: "no_key",
        alreadyWatchedOn: null,
      },
    });
    expect(sources.keyless.asked).toEqual([YOUTUBE_ID]);
    expect(warnings).toEqual([]);
  });

  it.each([
    ["key_refused", "key_refused", "answered 400 (badRequest)"],
    ["quota_used_up", "quota_used_up", "answered 403 (quotaExceeded)"],
    ["unreachable", "youtube_unreachable", "no answer within 5000 ms"],
    ["unexpected_response", "youtube_unreachable", "answered 418"],
  ] as const)(
    "falls back to oEmbed when the Data API fails with %s, and logs it",
    async (failure, gap, detail) => {
      const { preview, warnings } = setUp(
        unavailable(failure, detail),
        found(FROM_OEMBED),
      );

      expect(await preview.execute(LINK)).toMatchObject({
        outcome: "preview",
        video: {
          title: FROM_OEMBED.title,
          channel: FROM_OEMBED.channel,
          durationSeconds: null,
          source: "oembed",
          gap,
        },
      });
      expect(warnings).toEqual([
        `${KEYED_SERVICE} gave no details of the video ${YOUTUBE_ID}: ${detail}`,
      ]);
    },
  );

  it("never shows a duration from oEmbed", async () => {
    const { preview } = setUp(
      null,
      found({ ...FROM_OEMBED, durationSeconds: 754 }),
    );

    expect(await preview.execute(LINK)).toMatchObject({
      video: { durationSeconds: null, gap: "no_key" },
    });
  });

  it("asks for everything when neither source answers, with the thumbnail derived from the link", async () => {
    const { preview, warnings } = setUp(
      unavailable("unreachable", "could not be reached"),
      unavailable("unreachable", "could not be reached"),
    );

    expect(await preview.execute(LINK)).toEqual({
      outcome: "preview",
      video: {
        youtubeId: YOUTUBE_ID,
        title: null,
        channel: null,
        channelId: null,
        durationSeconds: null,
        thumbnailUrl: DEFAULT_THUMBNAIL,
        source: "none",
        gap: "youtube_unreachable",
        alreadyWatchedOn: null,
      },
    });
    expect(warnings).toEqual([
      `${KEYED_SERVICE} gave no details of the video ${YOUTUBE_ID}: could not be reached`,
      `${KEYLESS_SERVICE} gave no details of the video ${YOUTUBE_ID}: could not be reached`,
    ]);
  });

  it("asks for everything without a key and without network", async () => {
    const { preview } = setUp(
      null,
      unavailable("unreachable", "could not be reached"),
    );

    expect(await preview.execute(LINK)).toMatchObject({
      video: { title: null, source: "none", gap: "youtube_unreachable" },
    });
  });

  it("asks for everything when YouTube withholds the details of the video", async () => {
    const { preview } = setUp(null, unavailable("withheld", "answered 401"));

    expect(await preview.execute(LINK)).toMatchObject({
      video: { title: null, source: "none", gap: "details_withheld" },
    });
  });

  it("answers that YouTube does not know the video, from either source", async () => {
    expect(
      await setUp(UNKNOWN_VIDEO, found(FROM_OEMBED)).preview.execute(LINK),
    ).toEqual({ outcome: "unknown_video" });
    expect(await setUp(null, UNKNOWN_VIDEO).preview.execute(LINK)).toEqual({
      outcome: "unknown_video",
    });
    expect(
      await setUp(
        unavailable("key_refused", "answered 400"),
        UNKNOWN_VIDEO,
      ).preview.execute(LINK),
    ).toEqual({ outcome: "unknown_video" });
  });

  it("replaces a thumbnail that is not on the image host of YouTube", async () => {
    const { preview } = setUp(
      found({
        ...FROM_DATA_API,
        thumbnailUrl: "https://example.org/thumbnail.jpg",
      }),
      found(FROM_OEMBED),
    );

    expect(await preview.execute(LINK)).toMatchObject({
      video: { thumbnailUrl: DEFAULT_THUMBNAIL },
    });
  });

  it("says when the video was last watched", async () => {
    const { preview, videos } = setUp(found(FROM_DATA_API), found(FROM_OEMBED));
    const entry = {
      youtubeId: YOUTUBE_ID,
      title: FROM_DATA_API.title,
      channel: FROM_DATA_API.channel,
      channelId: null,
      durationSeconds: 754,
      thumbnailUrl: DEFAULT_THUMBNAIL,
    };
    await videos.add({ ...entry, day: unsafeCalendarDate(2026, 11, 20) });
    await videos.add({ ...entry, day: unsafeCalendarDate(2026, 11, 28) });
    await videos.add({
      ...entry,
      youtubeId: "zZ9-yX_8wVu",
      day: unsafeCalendarDate(2026, 12, 2),
    });

    expect(await preview.execute(LINK)).toMatchObject({
      video: { alreadyWatchedOn: unsafeCalendarDate(2026, 11, 28) },
    });
  });

  it.each([
    ["harbour lights", "not_a_link"],
    ["https://vimeo.com/123456789", "another_site"],
    ["https://music.youtube.com/watch?v=aB3_dE-9xYz", "youtube_music"],
    ["https://www.youtube.com/playlist?list=PLx0123456789", "not_a_video"],
  ] as const)("refuses %s without asking YouTube", async (link, reason) => {
    const { preview, sources } = setUp(
      found(FROM_DATA_API),
      found(FROM_OEMBED),
    );

    expect(await preview.execute(link)).toEqual({ outcome: "refused", reason });
    expect(sources.keyed?.asked).toEqual([]);
    expect(sources.keyless.asked).toEqual([]);
  });
});
