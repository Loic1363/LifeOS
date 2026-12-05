import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  EPISODE_EQUIVALENT_MINUTES,
  EPISODE_EQUIVALENT_SECONDS,
  englishTimeOfWeek,
  englishViewings,
  episodesWorthOf,
  weekSpanOf,
} from "./english-time.js";

const MONDAY = unsafeCalendarDate(2026, 11, 30);
const THURSDAY = addDays(MONDAY, 3);
const SUNDAY = addDays(MONDAY, 6);

describe("the episode a video is worth", () => {
  it("is 40 minutes of video for one episode", () => {
    expect(EPISODE_EQUIVALENT_MINUTES).toBe(40);
    expect(EPISODE_EQUIVALENT_SECONDS).toBe(2400);
    expect(episodesWorthOf(2400)).toBe(1);
  });

  it("follows the duration: half an episode for 20 minutes, three for two hours", () => {
    expect(episodesWorthOf(1200)).toBe(0.5);
    expect(episodesWorthOf(7200)).toBe(3);
    expect(episodesWorthOf(600)).toBe(0.25);
    expect(episodesWorthOf(0)).toBe(0);
  });
});

describe("the English time of a week", () => {
  it("covers the ISO week of the day, Monday to Sunday", () => {
    expect(weekSpanOf(THURSDAY)).toEqual({ from: MONDAY, to: SUNDAY });
    expect(weekSpanOf(MONDAY)).toEqual({ from: MONDAY, to: SUNDAY });
    expect(weekSpanOf(SUNDAY)).toEqual({ from: MONDAY, to: SUNDAY });
  });

  it("counts each viewing with English audio as 40 minutes and each video by its duration", () => {
    expect(
      englishTimeOfWeek(
        [
          { day: MONDAY, audioLanguage: "english" },
          { day: THURSDAY, audioLanguage: "english" },
          { day: SUNDAY, audioLanguage: "english" },
        ],
        [
          { day: MONDAY, durationSeconds: 754 },
          { day: SUNDAY, durationSeconds: 3600 },
        ],
        THURSDAY,
      ),
    ).toEqual({
      from: MONDAY,
      to: SUNDAY,
      episodeCount: 3,
      seriesSeconds: 7200,
      videoCount: 2,
      videoSeconds: 4354,
      totalSeconds: 11_554,
    });
  });

  it("leaves out the viewings in French", () => {
    const viewings = [
      { day: MONDAY, audioLanguage: "english" as const },
      { day: MONDAY, audioLanguage: "french" as const },
    ];

    expect(englishViewings(viewings)).toEqual([viewings[0]]);
    expect(englishTimeOfWeek(viewings, [], MONDAY)).toMatchObject({
      episodeCount: 1,
      seriesSeconds: 2400,
      totalSeconds: 2400,
    });
  });

  it("leaves out what was watched in another week", () => {
    expect(
      englishTimeOfWeek(
        [
          { day: addDays(MONDAY, -1), audioLanguage: "english" },
          { day: addDays(SUNDAY, 1), audioLanguage: "english" },
        ],
        [
          { day: addDays(MONDAY, -1), durationSeconds: 900 },
          { day: addDays(SUNDAY, 1), durationSeconds: 900 },
        ],
        THURSDAY,
      ),
    ).toMatchObject({
      episodeCount: 0,
      videoCount: 0,
      totalSeconds: 0,
    });
  });

  it("counts a video watched twice in the week twice", () => {
    expect(
      englishTimeOfWeek(
        [],
        [
          { day: MONDAY, durationSeconds: 600 },
          { day: THURSDAY, durationSeconds: 600 },
        ],
        SUNDAY,
      ),
    ).toMatchObject({ videoCount: 2, videoSeconds: 1200, totalSeconds: 1200 });
  });
});
