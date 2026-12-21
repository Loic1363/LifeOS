import { describe, expect, it } from "vitest";
import {
  DEFAULT_DRINKS_LAYOUT,
  DEFAULT_LANGUAGE,
  DRINKS_LAYOUTS,
  DEFAULT_STYLE_ID,
  DEFAULT_THEME_ID,
  STYLE_ID_MAX_LENGTH,
  LANGUAGES,
  THEME_ID_MAX_LENGTH,
  drinksLayoutSchema,
  languageSchema,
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

describe("languageSchema", () => {
  it("knows English, the default, and French", () => {
    expect(LANGUAGES).toEqual(["en", "fr"]);
    expect(DEFAULT_LANGUAGE).toBe("en");
    expect(languageSchema.safeParse("fr").success).toBe(true);
    expect(languageSchema.safeParse("FR").success).toBe(false);
  });
});

describe("drinksLayoutSchema", () => {
  it("knows the tabs, the default, and the sidebar", () => {
    expect(DRINKS_LAYOUTS).toEqual(["tabs", "sidebar"]);
    expect(DEFAULT_DRINKS_LAYOUT).toBe("tabs");
    expect(drinksLayoutSchema.safeParse("sidebar").success).toBe(true);
    expect(drinksLayoutSchema.safeParse("cards").success).toBe(false);
    expect(settingsInputSchema.parse({ drinksLayout: "sidebar" })).toEqual({
      drinksLayout: "sidebar",
    });
  });
});

describe("settingsSchema", () => {
  it("holds the theme, the style and the language of the installation and nothing else", () => {
    const settings = {
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
      drinksLayout: "tabs",
    };
    expect(settingsSchema.parse(settings)).toEqual(settings);
    expect(
      settingsSchema.safeParse({ ...settings, language: "de" }).success,
    ).toBe(false);
    expect(settingsSchema.safeParse({ themeId: "default" }).success).toBe(
      false,
    );
    expect(settingsSchema.safeParse({}).success).toBe(false);
    expect(
      settingsSchema.safeParse({
        themeId: "default",
        styleId: "classic",
        language: "en",
        drinksLayout: "tabs",
        scheme: "dark",
      }).success,
    ).toBe(false);
  });
});

describe("settingsInputSchema", () => {
  it("takes the theme, the style, the language or several of them", () => {
    expect(settingsInputSchema.parse({ language: "fr" })).toEqual({
      language: "fr",
    });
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
