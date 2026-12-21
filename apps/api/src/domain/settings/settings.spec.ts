import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  DEFAULT_SETTINGS,
  STYLE_ID_MAX_LENGTH,
  STYLE_ID_MESSAGE,
  THEME_ID_MAX_LENGTH,
  THEME_ID_MESSAGE,
  changedSettings,
  createSettings,
  isStyleId,
  isThemeId,
} from "./settings.js";

const LATE_NOVEMBER = unsafeCalendarDate(2026, 11, 25);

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

describe("a style identifier", () => {
  it("follows the rule of a theme identifier, at most 40 characters", () => {
    expect(["classic", "source", "source-2"].map(isStyleId)).toEqual([
      true,
      true,
      true,
    ]);
    expect(["Classic", "source two", "", "-source"].map(isStyleId)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(isStyleId("a".repeat(STYLE_ID_MAX_LENGTH))).toBe(true);
    expect(isStyleId("a".repeat(STYLE_ID_MAX_LENGTH + 1))).toBe(false);
  });
});

describe("createSettings", () => {
  it("accepts a theme and a style the API has never heard of", () => {
    const draft = {
      themeId: "pixel-art",
      styleId: "studio",
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: null,
    } as const;

    expect(createSettings(draft)).toEqual({ ok: true, value: draft });
  });

  it("refuses identifiers that are not slugs, naming each of them", () => {
    expect(
      createSettings({
        themeId: "Default Dark",
        styleId: "Source",
        language: "en",
        drinksLayout: "tabs",
        statisticsFrom: null,
      }),
    ).toEqual({
      ok: false,
      issues: [
        { path: ["themeId"], message: THEME_ID_MESSAGE },
        { path: ["styleId"], message: STYLE_ID_MESSAGE },
      ],
    });
  });

  it("starts on the default theme, the Atlas style, English and an automatic start of the statistics", () => {
    expect(DEFAULT_SETTINGS).toEqual({
      themeId: "default",
      styleId: "atlas",
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: null,
    });
  });
});

describe("changedSettings", () => {
  const current = {
    themeId: "default-dark",
    styleId: "classic",
    language: "en",
    drinksLayout: "tabs",
    statisticsFrom: LATE_NOVEMBER,
  } as const;

  it("changes the theme only and keeps the style", () => {
    expect(changedSettings(current, { themeId: "default" })).toEqual({
      ok: true,
      value: { ...current, themeId: "default" },
    });
  });

  it("changes the style only and keeps the theme", () => {
    expect(changedSettings(current, { styleId: "source" })).toEqual({
      ok: true,
      value: { ...current, styleId: "source" },
    });
  });

  it("changes the language only and keeps the theme and the style", () => {
    expect(changedSettings(current, { language: "fr" })).toEqual({
      ok: true,
      value: { ...current, language: "fr" },
    });
  });

  it("changes the layout of Drinks only and keeps the rest", () => {
    expect(changedSettings(current, { drinksLayout: "sidebar" })).toEqual({
      ok: true,
      value: { ...current, drinksLayout: "sidebar" },
    });
  });

  it("changes both, or refuses the change that is not a slug", () => {
    expect(
      changedSettings(current, { themeId: "default", styleId: "source" }),
    ).toEqual({
      ok: true,
      value: { ...current, themeId: "default", styleId: "source" },
    });
    expect(changedSettings(current, { styleId: "Source" })).toEqual({
      ok: false,
      issues: [{ path: ["styleId"], message: STYLE_ID_MESSAGE }],
    });
  });
});
