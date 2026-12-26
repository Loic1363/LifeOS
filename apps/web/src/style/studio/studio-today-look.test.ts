import { describe, expect, it } from "vitest";
import { registryWithTestTheme } from "../../../test/test-themes";
import { contrastRatio } from "../color/contrast";
import { themeRegistry } from "../registered-themes";
import {
  ON_ITS_TRACK,
  studioTodayContrastException,
  studioTodayContrastPairsOf,
  studioTodayContrastShortfallsOf,
} from "./studio-today-contrast";
import { studioTodayLookOf } from "./studio-look";
import {
  studioTodayDarkColors,
  studioTodayLightColors,
  type StudioTodayColors,
} from "./studio-today-tokens";

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/;

function colorsIn(group: object): string[] {
  return Object.values(group).flatMap((value: unknown) =>
    typeof value === "string"
      ? [value]
      : typeof value === "object" && value !== null
        ? colorsIn(value)
        : [],
  );
}

function isGrey(color: string): boolean {
  const [, red, green, blue] = HEX.exec(color) ?? [];
  return red !== undefined && red === green && green === blue;
}

const schemes: readonly (readonly [string, StudioTodayColors])[] = [
  ["dark", studioTodayDarkColors],
  ["light", studioTodayLightColors],
];

describe("the look of Studio Today", () => {
  it("follows the scheme of the theme, whatever the theme", () => {
    for (const theme of registryWithTestTheme.themes) {
      expect(studioTodayLookOf(theme).colors, theme.id).toBe(
        theme.scheme === "dark"
          ? studioTodayDarkColors
          : studioTodayLightColors,
      );
    }
  });

  it("replaces only the colors of the map in the theme", () => {
    for (const theme of themeRegistry.themes) {
      const look = studioTodayLookOf(theme);
      expect(look.theme.map).toBe(look.colors.map);
      expect({ ...look.theme, map: theme.map }).toEqual(theme);
    }
  });

  it("gives its own marks, text styles, sizes and motion as Studio Today properties", () => {
    const { properties } = studioTodayLookOf(themeRegistry.resolve("default"));
    const names = Object.keys(properties);
    expect(names.every((name) => name.startsWith("--studio-today-"))).toBe(
      true,
    );
    expect(properties["--studio-today-color-track"]).toBe(
      studioTodayLightColors.track,
    );
    expect(properties["--studio-today-size-target-line"]).toBe("3px");
    expect(properties["--studio-today-motion-section-step"]).toBe("80ms");
    expect(
      names.some((name) => name.startsWith("--studio-today-color-map")),
    ).toBe(false);
  });

  it("draws everything of its own in neutral greys only", () => {
    for (const [scheme, colors] of schemes) {
      expect(
        colorsIn(colors).filter((color) => !isGrey(color)),
        scheme,
      ).toEqual([]);
    }
  });

  it("keeps every text at 4.5 : 1 and every mark at 3 : 1, in both themes", () => {
    for (const theme of themeRegistry.themes) {
      const { colors } = studioTodayLookOf(theme);
      expect(studioTodayContrastShortfallsOf(theme, colors), theme.id).toEqual(
        [],
      );
    }
  });

  it("lets only a light area colour stay under 3 : 1 on its own track, never under the written limit", () => {
    const below = themeRegistry.themes.flatMap((theme) =>
      studioTodayContrastPairsOf(theme, studioTodayLookOf(theme).colors)
        .filter(({ on }) => on === ON_ITS_TRACK)
        .map((pair) => ({
          theme: theme.scheme,
          ratio: contrastRatio(pair.color, pair.surface),
        }))
        .filter(({ ratio }) => ratio < 3),
    );
    expect(below.length).toBeGreaterThan(0);
    expect(below.every(({ theme }) => theme === "light")).toBe(true);
    expect(
      below.every(
        ({ ratio }) => ratio >= studioTodayContrastException.required,
      ),
    ).toBe(true);
    expect(studioTodayContrastException.reason).toMatch(/written beside/);
  });
});
