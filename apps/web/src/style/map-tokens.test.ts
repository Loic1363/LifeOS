import { describe, expect, it } from "vitest";
import {
  colorDistance,
  contrastRatio,
  themeRegistry,
  toCustomProperties,
} from ".";

const MUTED_CONTRAST = 1.7;

describe.each(themeRegistry.themes.map((theme) => ({ id: theme.id, theme })))(
  "the map of $id",
  ({ theme }) => {
    const { map, color, scheme } = theme;

    it("keeps its colors apart from its sizes: no size takes the name of a color", () => {
      const properties = toCustomProperties(theme);
      const names = Object.keys(map).map(
        (name) =>
          `--color-map-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}` as const,
      );

      expect(names.map((name) => properties[name])).toEqual(Object.values(map));
    });

    it("draws the track in the violet of the palette", () => {
      expect(map.track).toBe(color.area.sleep.accent);
    });

    it("keeps its background sober: near the ground, and as light or as dark as the theme", () => {
      for (const name of ["water", "green", "road", "roadMajor"] as const) {
        expect(contrastRatio(map[name], map.ground), name).toBeLessThan(
          MUTED_CONTRAST,
        );
        expect(colorDistance(map[name], map.ground), name).toBeGreaterThan(0);
      }
      const extreme = scheme === "dark" ? "#000000" : "#ffffff";
      expect(contrastRatio(map.ground, extreme)).toBeLessThan(1.4);
    });
  },
);
