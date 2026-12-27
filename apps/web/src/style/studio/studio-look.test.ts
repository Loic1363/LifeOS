import { describe, expect, it } from "vitest";
import { registryWithTestTheme } from "../../../test/test-themes";
import { contrastRatio } from "../color/contrast";
import { toCustomProperties } from "../custom-properties";
import { themeRegistry } from "../registered-themes";
import { contrastShortfallsOf } from "../theme-contrast";
import { studioContrastShortfallsOf } from "./studio-contrast";
import { studioLookOf } from "./studio-look";
import {
  studioDarkColors,
  studioLightColors,
  studioWideDarkColors,
  studioWideLightColors,
} from "./studio-tokens";

const themes = themeRegistry.themes.map((theme) => ({ id: theme.id, theme }));

const AREA_SQUARE = " square";

describe("the look of Studio", () => {
  it("follows the scheme of the theme, whatever the theme", () => {
    for (const theme of registryWithTestTheme.themes) {
      const dark = theme.scheme === "dark";
      expect(studioLookOf(theme, true).colors, theme.id).toBe(
        dark ? studioDarkColors : studioLightColors,
      );
      expect(studioLookOf(theme).colors, theme.id).toBe(
        dark ? studioWideDarkColors : studioWideLightColors,
      );
    }
  });

  it("puts the page beside the background of the sidebar, with one step to every inner surface", () => {
    expect(
      themes.map(({ theme }) => [
        theme.color.surface.sidebar,
        studioLookOf(theme).colors.window,
        studioLookOf(theme).colors.raised,
      ]),
    ).toEqual(
      themes.map(({ theme }) =>
        theme.scheme === "dark"
          ? ["#111111", "#191919", "#222222"]
          : ["#f7f7f7", "#ffffff", "#f5f5f5"],
      ),
    );
    for (const { theme } of themes) {
      const { colors } = studioLookOf(theme);
      expect(
        new Set([
          colors.raised,
          colors.control,
          colors.track,
          colors.trackLow,
          colors.trackHigh,
        ]),
        theme.id,
      ).toEqual(new Set([colors.raised]));
    }
  });

  it("leaves the shading of the coral column as it is", () => {
    expect([
      studioWideDarkColors.coralMark,
      studioWideDarkColors.coralMarkLow,
      studioWideLightColors.coralMark,
      studioWideLightColors.coralMarkLow,
    ]).toEqual(["#ff8a73", "#b64a35", "#d4553c", "#b23a22"]);
  });

  it("holds the palette chosen for the dark theme on the phone", () => {
    expect(studioDarkColors).toMatchObject({
      window: "#1d1d21",
      raised: "#26262b",
      text: "#f5f5f7",
      secondary: "#a6a6ae",
      coral: "#e2674f",
      coralMark: "#ff8a73",
      green: "#5ad097",
    });
  });

  it.each(themes)(
    "keeps every text of $id at 4.5 : 1 and every mark at 3 : 1",
    ({ theme }) => {
      for (const look of [studioLookOf(theme), studioLookOf(theme, true)]) {
        expect(studioContrastShortfallsOf(look.colors)).toEqual([]);
        expect(
          contrastShortfallsOf(look.theme).filter(
            ({ name }) => !name.endsWith(AREA_SQUARE),
          ),
        ).toEqual([]);
      }
    },
  );

  it.each(themes)(
    "keeps the levels of a day of $id apart from each other, and a day at zero apart from one that is not logged",
    ({ theme }) => {
      for (const { colors } of [
        studioLookOf(theme),
        studioLookOf(theme, true),
      ]) {
        const { window, matrix } = colors;
        for (const ramp of [matrix.drinks, matrix.amount]) {
          const levels = Object.values(ramp);
          levels.slice(1).forEach((color, index) => {
            expect(
              contrastRatio(color, levels[index] ?? ""),
              color,
            ).toBeGreaterThanOrEqual(1.5);
          });
        }
        expect(contrastRatio(matrix.stretch, matrix.free)).toBeGreaterThan(2);
        expect(contrastRatio(matrix.amount.one, matrix.zero)).toBeGreaterThan(
          2,
        );
        expect(contrastRatio(matrix.zero, window)).toBeGreaterThan(1.3);
        expect(contrastRatio(matrix.missing, window)).toBeGreaterThan(2.4);
      }
    },
  );

  it.each(themes)(
    "keeps the names of the theme tokens of $id and adds its own",
    ({ theme }) => {
      const look = studioLookOf(theme);
      const ofTheTheme = Object.keys(toCustomProperties(theme));
      expect(Object.keys(toCustomProperties(look.theme))).toEqual(ofTheTheme);
      for (const name of Object.keys(look.properties)) {
        expect(name).toMatch(/^--studio-/);
      }
      expect(look.properties["--studio-text-title-phone"]).toMatch(
        /^600 28px\/34px /,
      );
    },
  );
});
