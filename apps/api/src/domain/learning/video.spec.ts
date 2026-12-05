import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  CHANNEL_ID_MESSAGE,
  CHANNEL_MESSAGE,
  DURATION_MESSAGE,
  THUMBNAIL_MESSAGE,
  TITLE_MESSAGE,
  VIDEO_CHANNEL_MAX_LENGTH,
  VIDEO_TITLE_MAX_LENGTH,
  type Video,
  type VideoDetails,
  YOUTUBE_ID_MESSAGE,
  isThumbnailUrl,
  lastWatchedOn,
  newestFirst,
  thumbnailUrlOf,
  validateVideo,
  validateVideoEdit,
} from "./video.js";

const DAY = unsafeCalendarDate(2026, 12, 4);

function details(changes: Partial<VideoDetails> = {}): VideoDetails {
  return {
    youtubeId: "aB3_dE-9xYz",
    title: "Why harbours silt up",
    channel: "Tidewater Notes",
    channelId: "UCtidewaternotes000000001",
    durationSeconds: 754,
    thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
    day: DAY,
    ...changes,
  };
}

function video(id: number, changes: Partial<VideoDetails> = {}): Video {
  return { ...details(changes), id };
}

function issuesOf(changes: Partial<VideoDetails>) {
  const validated = validateVideo(details(changes));
  return validated.ok ? [] : validated.issues;
}

describe("a video entry", () => {
  it("is kept as given, its title and channel trimmed", () => {
    expect(
      validateVideo(
        details({ title: "  Why harbours silt up ", channel: " Tidewater " }),
      ),
    ).toEqual({
      ok: true,
      value: details({ title: "Why harbours silt up", channel: "Tidewater" }),
    });
  });

  it("may have no channel identifier", () => {
    expect(validateVideo(details({ channelId: null })).ok).toBe(true);
  });

  it("refuses what YouTube could not have given", () => {
    expect(issuesOf({ youtubeId: "short" })).toEqual([
      { path: ["youtubeId"], message: YOUTUBE_ID_MESSAGE },
    ]);
    expect(issuesOf({ channelId: "not an id" })).toEqual([
      { path: ["channelId"], message: CHANNEL_ID_MESSAGE },
    ]);
    expect(
      issuesOf({ thumbnailUrl: "https://example.org/vi/x/mqdefault.jpg" }),
    ).toEqual([{ path: ["thumbnailUrl"], message: THUMBNAIL_MESSAGE }]);
  });

  it("refuses a blank or too long title or channel", () => {
    expect(issuesOf({ title: "   " })).toEqual([
      { path: ["title"], message: TITLE_MESSAGE },
    ]);
    expect(issuesOf({ title: "t".repeat(VIDEO_TITLE_MAX_LENGTH + 1) })).toEqual(
      [{ path: ["title"], message: TITLE_MESSAGE }],
    );
    expect(issuesOf({ channel: "" })).toEqual([
      { path: ["channel"], message: CHANNEL_MESSAGE },
    ]);
    expect(
      issuesOf({ channel: "c".repeat(VIDEO_CHANNEL_MAX_LENGTH + 1) }),
    ).toEqual([{ path: ["channel"], message: CHANNEL_MESSAGE }]);
  });

  it("refuses a duration outside one second to one day, when added and when edited", () => {
    for (const durationSeconds of [0, -5, 86_401, 12.5]) {
      expect(issuesOf({ durationSeconds })).toEqual([
        { path: ["durationSeconds"], message: DURATION_MESSAGE },
      ]);
      expect(validateVideoEdit({ day: DAY, durationSeconds })).toEqual({
        ok: false,
        issues: [{ path: ["durationSeconds"], message: DURATION_MESSAGE }],
      });
    }
    expect(validateVideoEdit({ day: DAY, durationSeconds: 86_400 })).toEqual({
      ok: true,
      value: { day: DAY, durationSeconds: 86_400 },
    });
  });

  it("reports every fault at once", () => {
    expect(
      issuesOf({ youtubeId: "", title: "", durationSeconds: 0 }).map(
        (issue) => issue.path[0],
      ),
    ).toEqual(["youtubeId", "title", "durationSeconds"]);
  });
});

describe("the thumbnail of a video", () => {
  it("is on the image host of YouTube", () => {
    expect(thumbnailUrlOf("aB3_dE-9xYz")).toBe(
      "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
    );
    expect(isThumbnailUrl(thumbnailUrlOf("aB3_dE-9xYz"))).toBe(true);
  });

  it("is refused elsewhere, with a space or beyond 300 characters", () => {
    expect(isThumbnailUrl("https://i.ytimg.com.example.org/vi/x.jpg")).toBe(
      false,
    );
    expect(isThumbnailUrl("http://i.ytimg.com/vi/x.jpg")).toBe(false);
    expect(isThumbnailUrl("https://i.ytimg.com/vi/x y.jpg")).toBe(false);
    expect(isThumbnailUrl(`https://i.ytimg.com/${"x".repeat(300)}`)).toBe(
      false,
    );
  });
});

describe("the videos watched", () => {
  const first = video(1, { day: unsafeCalendarDate(2026, 11, 20) });
  const second = video(2, { day: unsafeCalendarDate(2026, 12, 1) });
  const sameDay = video(3, { day: unsafeCalendarDate(2026, 12, 1) });
  const other = video(4, { youtubeId: "zZ9-yX_8wVu", day: DAY });

  it("are listed from the most recent day, the latest entry of a day first", () => {
    expect(
      newestFirst([first, second, other, sameDay]).map((entry) => entry.id),
    ).toEqual([4, 3, 2, 1]);
  });

  it("tell the last day a video was watched, a rewatch included", () => {
    expect(lastWatchedOn([first, second, other], "aB3_dE-9xYz")).toEqual(
      unsafeCalendarDate(2026, 12, 1),
    );
    expect(lastWatchedOn([first, second], "zZ9-yX_8wVu")).toBeNull();
    expect(lastWatchedOn([], "aB3_dE-9xYz")).toBeNull();
  });
});
