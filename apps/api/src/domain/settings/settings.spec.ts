import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  THEME_ID_MAX_LENGTH,
  THEME_ID_MESSAGE,
  createSettings,
  isThemeId,
} from "./settings.js";

describe("a theme identifier", () => {
  it("is lower-case words joined by hyphens", () => {
    expect(
      ["default", "default-dark", "theme-2", "8-bit"].map(isThemeId),
    ).toEqual([true, true, true, true]);
  });

  it("is not upper case, spaced, empty, or hyphenated at an end or twice in a row", () => {
    expect(
      [
        "Default",
        "default dark",
        "",
        "-dark",
        "dark-",
        "default--dark",
        "default_dark",
        "../etc",
      ].map(isThemeId),
    ).toEqual([false, false, false, false, false, false, false, false]);
  });

  it("holds at most 40 characters", () => {
    expect(isThemeId("a".repeat(THEME_ID_MAX_LENGTH))).toBe(true);
    expect(isThemeId("a".repeat(THEME_ID_MAX_LENGTH + 1))).toBe(false);
  });
});

describe("createSettings", () => {
  it("accepts a theme the API has never heard of", () => {
    expect(createSettings({ themeId: "pixel-art" })).toEqual({
      ok: true,
      value: { themeId: "pixel-art" },
    });
  });

  it("refuses a theme identifier that is not a slug", () => {
    expect(createSettings({ themeId: "Default Dark" })).toEqual({
      ok: false,
      issues: [{ path: ["themeId"], message: THEME_ID_MESSAGE }],
    });
  });

  it("starts on the default theme", () => {
    expect(DEFAULT_SETTINGS).toEqual({ themeId: "default" });
  });
});
