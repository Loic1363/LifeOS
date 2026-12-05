import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  channelKeyAmong,
  channelKeysOf,
  channelsOf,
  normalizeChannelName,
} from "./video-channels.js";
import type { Video } from "./video.js";

function video(
  id: number,
  channel: string,
  channelId: string | null,
  day: number,
  durationSeconds = 600,
): Video {
  return {
    id,
    youtubeId: `video${String(id).padStart(6, "0")}`,
    title: `Video ${String(id)}`,
    channel,
    channelId,
    durationSeconds,
    thumbnailUrl: "https://i.ytimg.com/vi/x/mqdefault.jpg",
    day: unsafeCalendarDate(2026, 11, day),
  };
}

describe("the channels of the videos", () => {
  it("group by channel identifier, with the number of videos, the total time and the last day", () => {
    const videos = [
      video(1, "Tidewater Notes", "UCtide", 3, 600),
      video(2, "Saltmarsh Workshop", "UCsalt", 10, 1500),
      video(3, "Tidewater Notes", "UCtide", 12, 900),
    ];

    expect(channelsOf(videos)).toEqual([
      {
        key: "id:UCtide",
        name: "Tidewater Notes",
        videoCount: 2,
        totalSeconds: 1500,
        lastWatchedOn: unsafeCalendarDate(2026, 11, 12),
      },
      {
        key: "id:UCsalt",
        name: "Saltmarsh Workshop",
        videoCount: 1,
        totalSeconds: 1500,
        lastWatchedOn: unsafeCalendarDate(2026, 11, 10),
      },
    ]);
  });

  it("show the most recent name of a channel that was renamed", () => {
    const [channel] = channelsOf([
      video(1, "Tidewater", "UCtide", 3),
      video(2, "Tidewater Notes", "UCtide", 12),
      video(3, "Tide Water", "UCtide", 7),
    ]);

    expect(channel).toMatchObject({ name: "Tidewater Notes", videoCount: 3 });
  });

  it("keep two channels of the same name apart when both have an identifier", () => {
    expect(
      channelsOf([
        video(1, "Daily English", "UCfirst", 3),
        video(2, "Daily English", "UCsecond", 4),
      ]).map((channel) => channel.key),
    ).toEqual(["id:UCsecond", "id:UCfirst"]);
  });

  it("group by name the videos without an identifier, whatever the case and the spaces", () => {
    const videos = [
      video(1, "Northwind Kitchen", null, 3),
      video(2, "  northwind   KITCHEN ", null, 9),
      video(3, "Quillfeather History", null, 5),
    ];

    expect(channelsOf(videos)).toMatchObject([
      { key: "name:northwind kitchen", videoCount: 2 },
      { key: "name:quillfeather history", videoCount: 1 },
    ]);
    expect(normalizeChannelName("  northwind   KITCHEN ")).toBe(
      "northwind kitchen",
    );
  });

  it("put a video without an identifier with the identified channel of the same name", () => {
    const videos = [
      video(1, "Tidewater Notes", null, 2),
      video(2, "Tidewater Notes", "UCtide", 9),
      video(3, "tidewater notes", null, 11),
    ];

    expect(channelsOf(videos)).toMatchObject([
      { key: "id:UCtide", name: "tidewater notes", videoCount: 3 },
    ]);
    expect([...channelKeysOf(videos).values()]).toEqual([
      "id:UCtide",
      "id:UCtide",
      "id:UCtide",
    ]);
  });

  it("list the channels from the one watched last", () => {
    expect(
      channelsOf([
        video(1, "A", "UCa", 20),
        video(2, "B", "UCb", 25),
        video(3, "C", null, 22),
        video(4, "A", "UCa", 1),
      ]).map((channel) => channel.name),
    ).toEqual(["B", "C", "A"]);
  });

  it("have none without a video", () => {
    expect(channelsOf([])).toEqual([]);
  });
});

describe("the channel of one video", () => {
  it("is found among the others, and alone", () => {
    const identified = video(2, "Tidewater Notes", "UCtide", 9);
    const unidentified = video(1, "Tidewater Notes", null, 2);

    expect(channelKeyAmong(unidentified, [unidentified, identified])).toBe(
      "id:UCtide",
    );
    expect(channelKeyAmong(unidentified, [identified])).toBe("id:UCtide");
    expect(channelKeyAmong(unidentified, [])).toBe("name:tidewater notes");
    expect(channelKeyAmong(identified, [])).toBe("id:UCtide");
  });
});
