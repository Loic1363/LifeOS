import { describe, expect, it } from "vitest";
import { registryWithTestTheme } from "../../../test/test-themes";
import { toCustomProperties } from "../custom-properties";
import { themeRegistry } from "../registered-themes";
import { contrastShortfallsOf } from "../theme-contrast";
import { studioContrastShortfallsOf } from "./studio-contrast";
import { studioLookOf } from "./studio-look";
import { studioDarkColors, studioLightColors } from "./studio-tokens";

const themes = themeRegistry.themes.map((theme) => ({ id: theme.id, theme }));

const AREA_SQUARE = " square";

describe("the look of Studio", () => {
  it("follows the scheme of the theme, whatever the theme", () => {
    for (const theme of registryWithTestTheme.themes) {
      expect(studioLookOf(theme).colors, theme.id).toBe(
        theme.scheme === "dark" ? studioDarkColors : studioLightColors,
      );
    }
  });

  it("holds the palette chosen for the dark theme", () => {
    expect(studioDarkColors).toMatchObject({
      ground: "#0a0a0c",
      source: "#151518",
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
      const look = studioLookOf(theme);
      expect(studioContrastShortfallsOf(look.colors)).toEqual([]);
      expect(
        contrastShortfallsOf(look.theme).filter(
          ({ name }) => !name.endsWith(AREA_SQUARE),
        ),
      ).toEqual([]);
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
      expect(look.properties["--studio-text-title"]).toMatch(
        /^600 40px\/46px /,
      );
    },
  );
});
