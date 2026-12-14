import { describe, expect, it } from "vitest";
import {
  DEFAULT_STYLE_ID,
  DEFAULT_THEME_ID,
  STYLE_ID_MAX_LENGTH,
  THEME_ID_MAX_LENGTH,
  settingsInputSchema,
  settingsSchema,
  styleIdSchema,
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

describe("styleIdSchema", () => {
  it.each(["classic", "source", "source-2"])(
    "accepts the slug %s",
    (styleId) => {
      expect(styleIdSchema.parse(styleId)).toBe(styleId);
    },
  );

  it.each([
    ["an empty text", ""],
    ["upper-case letters", "Classic"],
    ["a space", "source two"],
    ["a path", "source/two"],
    ["a text longer than the limit", "a".repeat(STYLE_ID_MAX_LENGTH + 1)],
  ])("refuses %s", (_, styleId) => {
    expect(styleIdSchema.safeParse(styleId).success).toBe(false);
  });

  it("accepts the default style", () => {
    expect(styleIdSchema.safeParse(DEFAULT_STYLE_ID).success).toBe(true);
  });

  it("makes Atlas the default style", () => {
    expect(DEFAULT_STYLE_ID).toBe("atlas");
  });
});

describe("settingsSchema", () => {
  it("holds the theme and the style of the installation and nothing else", () => {
    expect(
      settingsSchema.parse({ themeId: "default-dark", styleId: "source" }),
    ).toEqual({ themeId: "default-dark", styleId: "source" });
    expect(settingsSchema.safeParse({ themeId: "default" }).success).toBe(
      false,
    );
    expect(settingsSchema.safeParse({}).success).toBe(false);
    expect(
      settingsSchema.safeParse({
        themeId: "default",
        styleId: "classic",
        scheme: "dark",
      }).success,
    ).toBe(false);
  });
});

describe("settingsInputSchema", () => {
  it("takes the theme, the style or both", () => {
    expect(settingsInputSchema.parse({ themeId: "default-dark" })).toEqual({
      themeId: "default-dark",
    });
    expect(settingsInputSchema.parse({ styleId: "source" })).toEqual({
      styleId: "source",
    });
    expect(
      settingsInputSchema.parse({ themeId: "default", styleId: "classic" }),
    ).toEqual({ themeId: "default", styleId: "classic" });
  });

  it("refuses an empty change, an unknown field and an invalid id", () => {
    expect(settingsInputSchema.safeParse({}).success).toBe(false);
    expect(
      settingsInputSchema.safeParse({ styleId: "source", scheme: "dark" })
        .success,
    ).toBe(false);
    expect(settingsInputSchema.safeParse({ styleId: "Source" }).success).toBe(
      false,
    );
  });
});
