import { describe, expect, it } from "vitest";
import {
  formatChannelSummary,
  formatEnglishWeekParts,
  formatEnglishWeekTotal,
  formatEpisodeEquivalence,
  formatHours,
  formatVideoCount,
  formatVideoLength,
  formatWeeklyEnglishGoal,
} from "./videos";

describe("the length of a video", () => {
  it.each([
    [45, "0:45"],
    [60, "1:00"],
    [754, "12:34"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [3765, "1:02:45"],
    [86_400, "24:00:00"],
    [0, "0:00"],
  ])("writes %d seconds as %s, as YouTube does", (seconds, text) => {
    expect(formatVideoLength(seconds)).toBe(text);
  });
});

describe("the counts and times of videos", () => {
  it("counts videos in words", () => {
    expect(formatVideoCount(0)).toBe("0 videos");
    expect(formatVideoCount(1)).toBe("1 video");
    expect(formatVideoCount(12)).toBe("12 videos");
  });

  it("writes hours with their minutes", () => {
    expect(formatHours(5)).toBe("5 h");
    expect(formatHours(7.5)).toBe("7 h 30 min");
    expect(formatHours(0.5)).toBe("30 min");
  });

  it("writes the weekly English total against its goal", () => {
    expect(formatEnglishWeekTotal(12_000, 5)).toBe("3 h 20 min of 5 h");
    expect(formatEnglishWeekTotal(0, 7.5)).toBe("0 min of 7 h 30 min");
  });

  it("splits the week into series and videos", () => {
    expect(
      formatEnglishWeekParts({
        episodeCount: 3,
        seriesSeconds: 7200,
        videoCount: 1,
        videoSeconds: 4800,
      }),
    ).toBe("Series 2 h (3 episodes) · Videos 1 h 20 min (1 video)");
    expect(
      formatEnglishWeekParts({
        episodeCount: 1,
        seriesSeconds: 2400,
        videoCount: 0,
        videoSeconds: 0,
      }),
    ).toBe("Series 40 min (1 episode) · Videos 0 min (0 videos)");
  });

  it("says what an episode counts as", () => {
    expect(formatEpisodeEquivalence(40)).toBe("An episode counts as 40 min");
  });

  it("writes the weekly English goal", () => {
    expect(formatWeeklyEnglishGoal(5)).toBe("5 h of English a week");
    expect(formatWeeklyEnglishGoal(2.5)).toBe("2 h 30 min of English a week");
  });

  it("sums up a channel", () => {
    expect(formatChannelSummary({ videoCount: 3, totalSeconds: 4017 })).toBe(
      "3 videos · 1 h 7 min",
    );
  });
});
