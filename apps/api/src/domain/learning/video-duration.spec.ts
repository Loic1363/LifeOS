import { describe, expect, it } from "vitest";
import {
  VIDEO_DURATION_MAX_SECONDS,
  isVideoDuration,
  parseIsoDuration,
} from "./video-duration.js";

describe("the duration YouTube gives", () => {
  it.each([
    ["PT45S", 45],
    ["PT12M34S", 754],
    ["PT1H2M3S", 3723],
    ["PT2H", 7200],
    ["PT90M", 5400],
    ["P1D", 86_400],
    ["PT1M", 60],
  ])("reads %s as %d seconds", (text, seconds) => {
    expect(parseIsoDuration(text)).toBe(seconds);
  });

  it.each(["P0D", "PT0S", "", "12:34", "PT", "P1DT1S", "PT1.5S", "P1W"])(
    "has no duration for %j, as for a live video",
    (text) => {
      expect(parseIsoDuration(text)).toBeNull();
    },
  );
});

describe("the duration of a video entry", () => {
  it("is a whole number of seconds from one second to one day", () => {
    expect(isVideoDuration(1)).toBe(true);
    expect(isVideoDuration(VIDEO_DURATION_MAX_SECONDS)).toBe(true);
    expect(isVideoDuration(0)).toBe(false);
    expect(isVideoDuration(VIDEO_DURATION_MAX_SECONDS + 1)).toBe(false);
    expect(isVideoDuration(12.5)).toBe(false);
  });
});
