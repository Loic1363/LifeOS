import { describe, expect, it } from "vitest";
import {
  YOUTUBE_API_KEY_MAX_LENGTH,
  loadVideoConfiguration,
} from "./video-configuration.js";

describe("loadVideoConfiguration", () => {
  it("has no key when the variable is missing or empty", () => {
    expect(loadVideoConfiguration({})).toEqual({ youtubeApiKey: null });
    expect(loadVideoConfiguration({ YOUTUBE_API_KEY: "  " })).toEqual({
      youtubeApiKey: null,
    });
  });

  it("reads and trims the key", () => {
    expect(
      loadVideoConfiguration({ YOUTUBE_API_KEY: " key-of-the-owner_01 " }),
    ).toEqual({ youtubeApiKey: "key-of-the-owner_01" });
  });

  it("refuses a key that could not travel in a header, without printing it", () => {
    const refusals = [
      "two words",
      "first\nsecond",
      "x".repeat(YOUTUBE_API_KEY_MAX_LENGTH + 1),
    ].map((value) => {
      try {
        loadVideoConfiguration({ YOUTUBE_API_KEY: value });
        return "";
      } catch (error) {
        return error instanceof Error ? error.message : "";
      }
    });

    for (const message of refusals) {
      expect(message).toContain("YOUTUBE_API_KEY");
      expect(message).not.toContain("two words");
      expect(message).not.toContain("second");
      expect(message).not.toContain("xxxx");
    }
  });
});
