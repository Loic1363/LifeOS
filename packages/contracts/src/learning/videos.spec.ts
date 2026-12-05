import { describe, expect, it } from "vitest";
import {
  sightingInputSchema,
  sightingPlaceSchema,
  wordListQuerySchema,
} from "./vocabulary.js";
import {
  VIDEO_DURATION_MAX_SECONDS,
  VIDEO_LINK_MAX_LENGTH,
  VIDEO_LINK_REFUSALS,
  VIDEO_METADATA_GAPS,
  englishWeekSchema,
  videoDetailSchema,
  videoInputSchema,
  videoListResponseSchema,
  videoPreviewQuerySchema,
  videoPreviewResponseSchema,
  videoUpdateInputSchema,
} from "./videos.js";

const INPUT = {
  youtubeId: "aB3_dE-9xYz",
  title: "Why harbours silt up",
  channel: "Tidewater Notes",
  channelId: "UCtidewaternotes000000001",
  durationSeconds: 754,
  thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
};

const VIDEO = {
  id: 7,
  youtubeId: INPUT.youtubeId,
  title: INPUT.title,
  channel: INPUT.channel,
  channelKey: "id:UCtidewaternotes000000001",
  durationSeconds: INPUT.durationSeconds,
  thumbnailUrl: INPUT.thumbnailUrl,
  day: "2026-12-04",
  wordCount: 2,
};

const PREVIEW = {
  outcome: "preview",
  youtubeId: INPUT.youtubeId,
  title: INPUT.title,
  channel: INPUT.channel,
  channelId: INPUT.channelId,
  durationSeconds: INPUT.durationSeconds,
  thumbnailUrl: INPUT.thumbnailUrl,
  source: "youtube_data",
  gap: null,
  alreadyWatchedOn: null,
};

describe("the preview of a video", () => {
  it("takes a pasted link of at most 500 characters, trimmed", () => {
    expect(
      videoPreviewQuerySchema.parse({ url: "  https://youtu.be/aB3_dE-9xYz " }),
    ).toEqual({ url: "https://youtu.be/aB3_dE-9xYz" });
    expect(
      videoPreviewQuerySchema.safeParse({
        url: "h".repeat(VIDEO_LINK_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
    expect(videoPreviewQuerySchema.safeParse({ url: "  " }).success).toBe(
      false,
    );
  });

  it("answers the video with everything YouTube gave", () => {
    expect(videoPreviewResponseSchema.parse(PREVIEW)).toEqual(PREVIEW);
  });

  it("answers a video whose duration, title and channel are to be typed, with the reason", () => {
    for (const gap of VIDEO_METADATA_GAPS) {
      const preview = {
        ...PREVIEW,
        title: null,
        channel: null,
        channelId: null,
        durationSeconds: null,
        source: "none",
        gap,
        alreadyWatchedOn: "2026-11-28",
      };

      expect(videoPreviewResponseSchema.parse(preview)).toEqual(preview);
    }
  });

  it("answers why a link is refused, or that YouTube does not know the video", () => {
    for (const reason of VIDEO_LINK_REFUSALS) {
      expect(
        videoPreviewResponseSchema.parse({ outcome: "refused", reason }),
      ).toEqual({ outcome: "refused", reason });
    }
    expect(
      videoPreviewResponseSchema.parse({ outcome: "unknown_video" }),
    ).toEqual({ outcome: "unknown_video" });
  });

  it("refuses a thumbnail that is not on the image host of YouTube", () => {
    expect(
      videoPreviewResponseSchema.safeParse({
        ...PREVIEW,
        thumbnailUrl: "https://example.org/vi/aB3_dE-9xYz/mqdefault.jpg",
      }).success,
    ).toBe(false);
  });
});

describe("a video entry", () => {
  it("is added with what the preview showed, on a day or on the default one", () => {
    expect(videoInputSchema.parse(INPUT)).toEqual(INPUT);
    expect(videoInputSchema.parse({ ...INPUT, day: "2026-12-01" })).toEqual({
      ...INPUT,
      day: "2026-12-01",
    });
    expect(videoInputSchema.parse({ ...INPUT, channelId: null })).toEqual({
      ...INPUT,
      channelId: null,
    });
  });

  it("refuses an identifier that YouTube could not have given", () => {
    for (const youtubeId of ["short", "aB3_dE-9xYz0", "aB3 dE-9xYz"]) {
      expect(videoInputSchema.safeParse({ ...INPUT, youtubeId }).success).toBe(
        false,
      );
    }
  });

  it("keeps the duration between one second and one day", () => {
    for (const durationSeconds of [0, 1.5, VIDEO_DURATION_MAX_SECONDS + 1]) {
      expect(
        videoInputSchema.safeParse({ ...INPUT, durationSeconds }).success,
      ).toBe(false);
    }
    expect(
      videoInputSchema.safeParse({
        ...INPUT,
        durationSeconds: VIDEO_DURATION_MAX_SECONDS,
      }).success,
    ).toBe(true);
  });

  it("refuses a blank title or channel", () => {
    expect(videoInputSchema.safeParse({ ...INPUT, title: " " }).success).toBe(
      false,
    );
    expect(videoInputSchema.safeParse({ ...INPUT, channel: "" }).success).toBe(
      false,
    );
  });

  it("is edited by its day and its duration only", () => {
    expect(
      videoUpdateInputSchema.parse({ day: "2026-12-02", durationSeconds: 600 }),
    ).toEqual({ day: "2026-12-02", durationSeconds: 600 });
    expect(
      videoUpdateInputSchema.safeParse({
        day: "2026-12-02",
        durationSeconds: 600,
        title: "Another title",
      }).success,
    ).toBe(false);
  });

  it("is listed with its channel key and its number of words", () => {
    const list = {
      videos: [VIDEO],
      channels: [
        {
          key: VIDEO.channelKey,
          name: VIDEO.channel,
          videoCount: 1,
          totalSeconds: 754,
          lastWatchedOn: "2026-12-04",
        },
      ],
    };

    expect(videoListResponseSchema.parse(list)).toEqual(list);
  });

  it("is detailed with its address on YouTube and its words", () => {
    const detail = {
      ...VIDEO,
      watchUrl: "https://www.youtube.com/watch?v=aB3_dE-9xYz",
      words: [{ wordId: 3, term: "silt", meaning: "limon" }],
      sightingCount: 1,
    };

    expect(videoDetailSchema.parse(detail)).toEqual(detail);
  });
});

describe("a word met in a video", () => {
  it("is placed by the identifier of the video entry", () => {
    const sighting = {
      place: { kind: "video", videoId: 7 },
      line: null,
      contextNote: null,
    };

    expect(sightingInputSchema.parse(sighting)).toEqual(sighting);
  });

  it("is shown with the title and the channel of the video", () => {
    const place = {
      kind: "video",
      videoId: 7,
      title: VIDEO.title,
      channel: VIDEO.channel,
    };

    expect(sightingPlaceSchema.parse(place)).toEqual(place);
  });

  it("filters the vocabulary by video", () => {
    expect(wordListQuerySchema.parse({ videoId: "7" })).toEqual({
      videoId: "7",
    });
  });
});

describe("the English time of a week", () => {
  it("gives the series time, the video time, their total and the goal", () => {
    const week = {
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
      episodeCount: 3,
      episodeMinutes: 40,
      seriesSeconds: 7200,
      videoCount: 2,
      videoSeconds: 1800,
      totalSeconds: 9000,
      goalHours: 5,
    };

    expect(englishWeekSchema.parse(week)).toEqual(week);
  });
});
