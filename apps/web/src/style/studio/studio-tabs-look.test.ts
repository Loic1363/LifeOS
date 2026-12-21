import { describe, expect, it } from "vitest";
import { contrastRatio } from "../color/contrast";
import { themeRegistry } from "../registered-themes";
import { studioLookOf, studioTabsLookOf } from "./studio-look";
import {
  studioContrastExceptions,
  studioTabsContrastPairsOf,
  studioTabsContrastShortfallsOf,
} from "./studio-tabs-contrast";

const themes = themeRegistry.themes.map((theme) => ({ id: theme.id, theme }));

describe("the look of a Studio page with tabs", () => {
  it("has a ground, closed tabs and a panel, the ground being that of the sidebar", () => {
    expect(
      themes.map(({ theme }) => {
        const { colors } = studioTabsLookOf(theme);
        return [
          theme.color.surface.sidebar,
          colors.ground,
          colors.closedTab,
          colors.window,
        ];
      }),
    ).toEqual(
      themes.map(({ theme }) =>
        theme.scheme === "dark"
          ? ["#111111", "#111111", "#151515", "#191919"]
          : ["#f7f7f7", "#f7f7f7", "#eeeeee", "#ffffff"],
      ),
    );
  });

  it("uses the deep blue of direction B for alcohol-free days, and leaves the window of Studio in green", () => {
    for (const { theme } of themes.filter(
      (each) => each.theme.scheme === "dark",
    )) {
      expect(studioTabsLookOf(theme).colors.matrix.free).toBe("#1d4561");
      expect(studioLookOf(theme).colors.matrix.free).toBe("#287c69");
    }
  });

  it.each(themes)(
    "keeps every text of $id at 4.5 : 1 and every mark at 3 : 1, but for the written exception",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);

      expect(studioTabsContrastShortfallsOf(colors)).toEqual([]);
    },
  );

  it("has one written exception, with its reason, for a mark that exists", () => {
    const [first] = themes;
    const names = studioTabsContrastPairsOf(
      studioTabsLookOf(first?.theme ?? themeRegistry.resolve("default")).colors,
    ).map(({ name }) => name);

    expect(studioContrastExceptions.map(({ mark }) => mark)).toEqual([
      "alcohol-free day",
    ]);
    for (const { mark, reason, required } of studioContrastExceptions) {
      expect(names).toContain(mark);
      expect(required).toBe(1.5);
      expect(reason).toMatch(/filled square .* outlined one/);
    }
  });

  it.each(themes)(
    "keeps the marks of $id apart: the current stretch, the levels, zero and not logged",
    ({ theme }) => {
      const { matrix, window } = studioTabsLookOf(theme).colors;

      expect(contrastRatio(matrix.stretch, matrix.free)).toBeGreaterThanOrEqual(
        1.5,
      );
      for (const ramp of [matrix.drinks, matrix.amount, matrix.energy]) {
        const levels = Object.values(ramp);
        levels.slice(1).forEach((color, index) => {
          expect(
            contrastRatio(color, levels[index] ?? ""),
            color,
          ).toBeGreaterThanOrEqual(1.5);
        });
      }
      expect(contrastRatio(matrix.amount.one, matrix.zero)).toBeGreaterThan(2);
      expect(contrastRatio(matrix.energy.one, matrix.zero)).toBeGreaterThan(2);
      expect(contrastRatio(matrix.missing, window)).toBeGreaterThan(2.4);
    },
  );
});
