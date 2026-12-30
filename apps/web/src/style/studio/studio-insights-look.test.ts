import { describe, expect, it } from "vitest";
import { contrastRatio } from "../color/contrast";
import { toCustomProperties } from "../custom-properties";
import { themeRegistry } from "../registered-themes";
import { shortfallsOf } from "../theme-contrast";
import {
  SERIES_TONES,
  seriesToneColor,
  seriesToneToken,
  seriesToneValueIn,
} from "./series-tones";
import { studioTabsLookOf } from "./studio-look";
import { studioTabsContrastPairsOf } from "./studio-tabs-contrast";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "./studio-tabs-tokens";

const LEAST_MARK_CONTRAST = 3;

const themes = themeRegistry.themes.map((theme) => ({ id: theme.id, theme }));

describe("the look of Insights in Studio", () => {
  it.each(themes)(
    "gives $id a together, an opposite, a matrix cell and a rule as Studio tokens",
    ({ theme }) => {
      const { colors, properties } = studioTabsLookOf(theme);
      const dark = theme.scheme === "dark";

      expect(colors.insights).toEqual(
        dark
          ? {
              together: "#e9e9e9",
              opposite: "#ff7a59",
              cell: "#262626",
              rule: "#2a2a2a",
            }
          : {
              together: "#3a3a3a",
              opposite: "#c43e1c",
              cell: "#f0f0f0",
              rule: "#e3e3e3",
            },
      );
      expect(properties).toMatchObject({
        "--studio-color-insights-together": colors.insights.together,
        "--studio-color-insights-opposite": colors.insights.opposite,
        "--studio-color-insights-cell": colors.insights.cell,
        "--studio-color-insights-rule": colors.insights.rule,
      });
    },
  );

  it.each(themes)(
    "keeps together and opposite at 3 : 1 on the panel and on a cell in $id",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);
      const pairs = studioTabsContrastPairsOf(colors).filter(({ name }) =>
        name.startsWith("series that go"),
      );

      expect(pairs).toHaveLength(4);
      expect(shortfallsOf(pairs)).toEqual([]);
    },
  );

  it("gives the matrix, the pair, the rows, the bars and the curves their sizes, corners and motion as tokens", () => {
    expect(studioTabsSizesPx).toMatchObject({
      insightsCell: 40,
      insightsDotLight: 12,
      insightsDotClear: 20,
      insightsDotStrong: 28,
      insightsScatter: 260,
      insightsDumbbellRow: 44,
      insightsAftermathPlot: 170,
      insightsCurve: 90,
    });
    expect(studioTabsRadiiPx).toMatchObject({
      insightsCell: 9,
      insightsTile: 16,
      insightsBar: 7,
    });
    expect(studioTabsMotionMs).toMatchObject({
      insightsPop: 500,
      insightsPopStep: 50,
      insightsRise: 500,
      insightsRiseStep: 60,
      insightsDraw: 1100,
      insightsGrow: 700,
    });
    expect(
      studioTabsSizesPx.insightsDotStrong +
        2 * studioTabsSizesPx.insightsCellInset,
    ).toBeLessThanOrEqual(studioTabsSizesPx.insightsCell);
  });
});

describe("the color of a series", () => {
  it("names one token per area and the neutral marker", () => {
    expect(SERIES_TONES.map(seriesToneToken)).toEqual([
      "--color-area-body-accent",
      "--color-area-sleep-accent",
      "--color-area-activity-accent",
      "--color-area-heart-accent",
      "--color-area-drinks-accent",
      "--color-area-social-accent",
      "--color-area-learning-accent",
      "--color-area-gym-accent",
      "--color-marker-neutral",
    ]);
    expect(seriesToneColor("sleep")).toBe("var(--color-area-sleep-accent)");
  });

  it.each(themes)(
    "draws every tone of $id with the sidebar token, at 3 : 1 on the panel",
    ({ theme }) => {
      const properties = toCustomProperties(theme);
      const { window } = studioTabsLookOf(theme).colors;

      for (const tone of SERIES_TONES) {
        const value = seriesToneValueIn(theme, tone);
        expect(properties[seriesToneToken(tone)], tone).toBe(value);
        expect(
          contrastRatio(value, window),
          `${tone} ${value}`,
        ).toBeGreaterThanOrEqual(LEAST_MARK_CONTRAST);
      }
    },
  );
});
