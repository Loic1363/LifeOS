import type {
  EnglishWeek,
  Video,
  VideoChannel,
  VideoPreview,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  LINK_REFUSALS,
  alreadyWatchedNote,
  channelHeading,
  draftOfPreview,
  englishWeekView,
  fieldsAsked,
  gapNote,
  videoCaption,
  videoCaptionLines,
  videoInputOf,
  videoRemovalQuestion,
  videosByChannel,
  viewingLine,
} from "./video-view";

const PREVIEW: VideoPreview = {
  outcome: "preview",
  youtubeId: "aB3_dE-9xYz",
  title: "Why harbours silt up",
  channel: "Tidewater Notes",
  channelId: "UCtidewaternotes000000001",
  durationSeconds: 754,
  thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
  source: "youtube_data",
  gap: null,
  alreadyWatchedOn: null,
};

const WITHOUT_DURATION: VideoPreview = {
  ...PREVIEW,
  channelId: null,
  durationSeconds: null,
  source: "oembed",
  gap: "no_key",
};

const BARE: VideoPreview = {
  ...WITHOUT_DURATION,
  title: null,
  channel: null,
  source: "none",
  gap: "youtube_unreachable",
};

function video(id: number, changes: Partial<Video> = {}): Video {
  return {
    id,
    youtubeId: "aB3_dE-9xYz",
    title: "Why harbours silt up",
    channel: "Tidewater Notes",
    channelKey: "id:UCtide",
    durationSeconds: 754,
    thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
    day: "2026-12-03",
    wordCount: 2,
    ...changes,
  };
}

describe("the message of a refused link", () => {
  it("says what to paste instead, for every refusal", () => {
    expect(LINK_REFUSALS.not_a_link).toContain("isn't a link");
    expect(LINK_REFUSALS.another_site).toContain("Only YouTube links");
    expect(LINK_REFUSALS.youtube_music).toContain("YouTube Music");
    expect(LINK_REFUSALS.not_a_video).toContain("playlist");
    for (const message of Object.values(LINK_REFUSALS)) {
      expect(message).toMatch(/Paste|youtube\.com/);
    }
  });
});

describe("the reason something is to be typed", () => {
  it("is nothing when YouTube gave everything", () => {
    expect(gapNote(PREVIEW)).toBeNull();
  });

  it.each([
    ["no_key", "No YouTube key is set"],
    ["key_refused", "YouTube refused the key of LifeOS"],
    ["quota_used_up", "Today's YouTube allowance is used up"],
    ["no_duration", "YouTube gives no duration for this video"],
  ] as const)("says why the duration is missing: %s", (gap, start) => {
    const note = gapNote({ gap, source: "oembed" });

    expect(note).toContain(start);
    expect(note).toContain("Type the duration to add the video.");
  });

  it("tells a slow YouTube from an unreachable one", () => {
    expect(gapNote({ gap: "youtube_unreachable", source: "oembed" })).toBe(
      "YouTube didn't answer in time for the duration. Type the duration to add the video.",
    );
    expect(gapNote({ gap: "youtube_unreachable", source: "none" })).toBe(
      "YouTube can't be reached. Type the title, the channel and the duration to add the video anyway.",
    );
  });

  it("says when YouTube withholds the details", () => {
    expect(gapNote({ gap: "details_withheld", source: "none" })).toBe(
      "YouTube doesn't share the details of this video. Type the title, the channel and the duration to add the video anyway.",
    );
  });
});

describe("the video to add", () => {
  it("asks for nothing when YouTube gave everything, and is ready at once", () => {
    expect(fieldsAsked(PREVIEW)).toEqual({
      title: false,
      channel: false,
      duration: false,
    });
    expect(
      videoInputOf(PREVIEW, draftOfPreview(PREVIEW), "2026-12-04"),
    ).toEqual({
      youtubeId: "aB3_dE-9xYz",
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
      channelId: "UCtidewaternotes000000001",
      durationSeconds: 754,
      thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
      day: "2026-12-04",
    });
  });

  it("asks for the duration alone after oEmbed, and waits for a valid one", () => {
    const draft = draftOfPreview(WITHOUT_DURATION);

    expect(fieldsAsked(WITHOUT_DURATION)).toEqual({
      title: false,
      channel: false,
      duration: true,
    });
    expect(draft.duration).toBe("");
    expect(videoInputOf(WITHOUT_DURATION, draft, "2026-12-04")).toBeNull();
    expect(
      videoInputOf(WITHOUT_DURATION, { ...draft, duration: "12:6" }, undefined),
    ).toBeNull();
    expect(
      videoInputOf(
        WITHOUT_DURATION,
        { ...draft, duration: "12:34" },
        undefined,
      ),
    ).toMatchObject({ durationSeconds: 754, channelId: null });
  });

  it("asks for the title, the channel and the duration when YouTube gave nothing", () => {
    const draft = draftOfPreview(BARE);

    expect(fieldsAsked(BARE)).toEqual({
      title: true,
      channel: true,
      duration: true,
    });
    expect(videoInputOf(BARE, { ...draft, duration: "5:00" }, undefined)).toBe(
      null,
    );
    expect(
      videoInputOf(
        BARE,
        { title: "  A typed title ", channel: " A channel ", duration: "5:00" },
        "2026-12-01",
      ),
    ).toEqual({
      youtubeId: "aB3_dE-9xYz",
      title: "A typed title",
      channel: "A channel",
      channelId: null,
      durationSeconds: 300,
      thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
      day: "2026-12-01",
    });
  });

  it("refuses a typed title or channel beyond what a video may hold", () => {
    expect(
      videoInputOf(
        BARE,
        { title: "t".repeat(201), channel: "A channel", duration: "5:00" },
        undefined,
      ),
    ).toBeNull();
    expect(
      videoInputOf(
        BARE,
        { title: "A title", channel: "c".repeat(121), duration: "5:00" },
        undefined,
      ),
    ).toBeNull();
  });

  it("leaves the day to the server when none is known yet", () => {
    expect(
      videoInputOf(PREVIEW, draftOfPreview(PREVIEW), undefined),
    ).not.toHaveProperty("day");
  });

  it("says when it was already watched", () => {
    expect(alreadyWatchedNote(PREVIEW)).toBeNull();
    expect(
      alreadyWatchedNote({ ...PREVIEW, alreadyWatchedOn: "2026-11-28" }),
    ).toBe("Already watched on 28 Nov 2026");
  });
});

describe("a video of the list", () => {
  it("is captioned with its channel, duration, day and number of words", () => {
    expect(videoCaption(video(1))).toBe(
      "Tidewater Notes · 12:34 · 3 Dec 2026 · 2 words",
    );
    expect(
      videoCaption(video(1, { wordCount: 1, durationSeconds: 3765 })),
    ).toBe("Tidewater Notes · 1:02:45 · 3 Dec 2026 · 1 word");
  });

  it("is captioned on two lines on a phone, and without its channel under its channel", () => {
    expect(videoCaptionLines(video(1))).toEqual([
      "Tidewater Notes · 12:34",
      "3 Dec 2026 · 2 words",
    ]);
    expect(videoCaptionLines(video(1), false)).toEqual([
      "12:34",
      "3 Dec 2026 · 2 words",
    ]);
    expect(videoCaption(video(1), false)).toBe("12:34 · 3 Dec 2026 · 2 words");
  });

  it("is summed up by its duration and its day in the panel", () => {
    expect(viewingLine(video(1))).toBe("12:34 · Watched 3 Dec 2026");
  });

  it("asks before it is removed, naming the word sightings that go with it", () => {
    expect(videoRemovalQuestion("A video", 0)).toBe('Remove "A video"?');
    expect(videoRemovalQuestion("A video", 1)).toBe(
      'Remove "A video" and its word sighting?',
    );
    expect(videoRemovalQuestion("A video", 3)).toBe(
      'Remove "A video" and its 3 word sightings?',
    );
  });
});

describe("the videos grouped by channel", () => {
  const channels: VideoChannel[] = [
    {
      key: "id:UCtide",
      name: "Tidewater Notes",
      videoCount: 2,
      totalSeconds: 1508,
      lastWatchedOn: "2026-12-03",
    },
    {
      key: "name:saltmarsh workshop",
      name: "Saltmarsh Workshop",
      videoCount: 1,
      totalSeconds: 4017,
      lastWatchedOn: "2026-12-01",
    },
  ];
  const videos = [
    video(3),
    video(2, { channelKey: "name:saltmarsh workshop", day: "2026-12-01" }),
    video(1, { day: "2026-11-20" }),
  ];

  it("keep the order of the channels and of the videos, each video under its channel", () => {
    expect(
      videosByChannel(videos, channels).map((group) => [
        group.channel.name,
        group.videos.map((entry) => entry.id),
      ]),
    ).toEqual([
      ["Tidewater Notes", [3, 1]],
      ["Saltmarsh Workshop", [2]],
    ]);
  });

  it("head each channel with its number of videos, its total time and its last day", () => {
    expect(channels.map(channelHeading)).toEqual([
      "2 videos · 25 min · Last watched 3 Dec 2026",
      "1 video · 1 h 7 min · Last watched 1 Dec 2026",
    ]);
  });
});

describe("the English time of the week", () => {
  const week: EnglishWeek = {
    weekStart: "2026-11-30",
    weekEnd: "2026-12-06",
    episodeCount: 3,
    episodeMinutes: 40,
    seriesSeconds: 7200,
    videoCount: 2,
    videoSeconds: 4800,
    totalSeconds: 12_000,
    goalHours: 5,
  };

  it("is written against its goal, with its share, its parts and what an episode counts as", () => {
    expect(englishWeekView(week)).toEqual({
      total: "3 h 20 min of 5 h",
      fraction: 12_000 / 18_000,
      parts: "Series 2 h (3 episodes) · Videos 1 h 20 min (2 videos)",
      span: "This week · Mon–Sun",
      note: "An episode counts as 40 min",
    });
  });

  it("never fills more than the whole track", () => {
    expect(englishWeekView({ ...week, totalSeconds: 30_000 }).fraction).toBe(1);
    expect(englishWeekView({ ...week, totalSeconds: 0 }).fraction).toBe(0);
  });
});
