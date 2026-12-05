import { describe, expect, it } from "vitest";
import { parseYoutubeLink, watchUrlOf } from "./youtube-link.js";

const VIDEO = { ok: true, youtubeId: "aB3_dE-9xYz" };

describe("a pasted YouTube link", () => {
  it.each([
    "https://www.youtube.com/watch?v=aB3_dE-9xYz",
    "https://youtube.com/watch?v=aB3_dE-9xYz",
    "http://www.youtube.com/watch?v=aB3_dE-9xYz",
    "https://m.youtube.com/watch?v=aB3_dE-9xYz",
    "https://youtu.be/aB3_dE-9xYz",
    "https://www.youtube.com/shorts/aB3_dE-9xYz",
    "https://m.youtube.com/shorts/aB3_dE-9xYz/",
    "youtube.com/watch?v=aB3_dE-9xYz",
    "youtu.be/aB3_dE-9xYz",
    "  https://WWW.YouTube.com/watch?v=aB3_dE-9xYz  ",
  ])("gives the video of %s", (link) => {
    expect(parseYoutubeLink(link)).toEqual(VIDEO);
  });

  it.each([
    "https://www.youtube.com/watch?v=aB3_dE-9xYz&t=95s",
    "https://www.youtube.com/watch?t=95&v=aB3_dE-9xYz",
    "https://www.youtube.com/watch?v=aB3_dE-9xYz&list=PLx0123456789&index=4",
    "https://youtu.be/aB3_dE-9xYz?si=Tr4ck1ngT0ken&t=12",
    "https://www.youtube.com/shorts/aB3_dE-9xYz?feature=share",
    "https://www.youtube.com/watch?v=aB3_dE-9xYz&utm_source=mail#chapter",
  ])("ignores the time, the playlist and the tracking of %s", (link) => {
    expect(parseYoutubeLink(link)).toEqual(VIDEO);
  });

  it.each([
    "",
    "   ",
    "harbour lights episode 3",
    "aB3_dE-9xYz",
    "ftp://x.y/z",
  ])("refuses %j as not a link", (text) => {
    expect(parseYoutubeLink(text)).toEqual({
      ok: false,
      reason: "not_a_link",
    });
  });

  it.each([
    "https://vimeo.com/123456789",
    "https://example.org/watch?v=aB3_dE-9xYz",
    "https://youtube.com.example.org/watch?v=aB3_dE-9xYz",
    "https://notyoutube.com/watch?v=aB3_dE-9xYz",
    "https://www.youtu.be/aB3_dE-9xYz",
  ])("refuses %s as another site", (link) => {
    expect(parseYoutubeLink(link)).toEqual({
      ok: false,
      reason: "another_site",
    });
  });

  it("refuses YouTube Music", () => {
    expect(
      parseYoutubeLink("https://music.youtube.com/watch?v=aB3_dE-9xYz"),
    ).toEqual({ ok: false, reason: "youtube_music" });
  });

  it.each([
    "https://www.youtube.com/",
    "https://www.youtube.com/playlist?list=PLx0123456789",
    "https://www.youtube.com/@tidewaternotes",
    "https://www.youtube.com/results?search_query=harbour",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/watch?v=tooShort",
    "https://www.youtube.com/watch?v=aB3_dE-9xYz0",
    "https://www.youtube.com/embed/aB3_dE-9xYz",
    "https://youtu.be/",
    "https://youtu.be/aB3_dE-9xYz/extra",
  ])("refuses %s as not one video", (link) => {
    expect(parseYoutubeLink(link)).toEqual({
      ok: false,
      reason: "not_a_video",
    });
  });
});

describe("the address of a video on YouTube", () => {
  it("is its watch page", () => {
    expect(watchUrlOf("aB3_dE-9xYz")).toBe(
      "https://www.youtube.com/watch?v=aB3_dE-9xYz",
    );
  });
});
