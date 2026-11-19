import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_ID,
  THEME_ID_MAX_LENGTH,
  settingsSchema,
  themeIdSchema,
} from "./settings.js";

describe("themeIdSchema", () => {
  it.each(["default", "default-dark", "pixel-art-2"])(
    "accepts the slug %s",
    (themeId) => {
      expect(themeIdSchema.parse(themeId)).toBe(themeId);
    },
  );

  it.each([
    ["an empty text", ""],
    ["upper-case letters", "Default"],
    ["a space", "default dark"],
    ["a leading hyphen", "-dark"],
    ["a doubled hyphen", "default--dark"],
    ["a path", "default/dark"],
    ["a text longer than the limit", "a".repeat(THEME_ID_MAX_LENGTH + 1)],
  ])("refuses %s", (_, themeId) => {
    expect(themeIdSchema.safeParse(themeId).success).toBe(false);
  });

  it("accepts the default theme and a slug of the longest length", () => {
    expect(themeIdSchema.safeParse(DEFAULT_THEME_ID).success).toBe(true);
    expect(
      themeIdSchema.safeParse("a".repeat(THEME_ID_MAX_LENGTH)).success,
    ).toBe(true);
  });
});

describe("settingsSchema", () => {
  it("holds the theme of the installation and nothing else", () => {
    expect(settingsSchema.parse({ themeId: "default-dark" })).toEqual({
      themeId: "default-dark",
    });
    expect(settingsSchema.safeParse({}).success).toBe(false);
    expect(
      settingsSchema.safeParse({ themeId: "default", scheme: "dark" }).success,
    ).toBe(false);
  });
});
