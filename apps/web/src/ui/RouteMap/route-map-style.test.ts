import type { StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { themeRegistry, type Theme } from "../../style";
import { routeMapStyle, type MapBackground } from "./route-map-style";

const BACKGROUND: MapBackground = {
  tiles: "http://lifeos.test/api/road/map/tiles/{z}/{x}/{y}?version=v1",
  minZoom: 0,
  maxZoom: 12,
  bounds: { west: 172, south: -43.85, east: 173.1, north: -43.1 },
};
const ROUTE = {
  lines: [
    [
      { latitude: -43.58, longitude: 172.57 },
      { latitude: -43.55, longitude: 172.68 },
    ],
  ],
  places: [{ latitude: -43.55, longitude: 172.68 }],
};

const ADDRESS = /(?:https?:)?\/\/[^"\s]+/g;
const COLOR = /#[0-9a-f]{3,8}\b/gi;

function colorsOf(style: StyleSpecification): readonly string[] {
  return [...JSON.stringify(style).matchAll(COLOR)].map(([color]) => color);
}

function layerIds(style: StyleSpecification): readonly string[] {
  return style.layers.map((layer) => layer.id);
}

describe.each(themeRegistry.themes.map((theme) => ({ id: theme.id, theme })))(
  "the map style in $id",
  ({ theme }: { theme: Theme }) => {
    const style = routeMapStyle({ background: BACKGROUND, ...ROUTE }, theme);

    it("takes every color from the map tokens, and uses them all", () => {
      const tokens = new Set(Object.values(theme.map));

      expect(new Set(colorsOf(style))).toEqual(tokens);
    });

    it("asks LifeOS for its tiles and nothing else: no font, no picture, no other address", () => {
      expect(style.glyphs).toBeUndefined();
      expect(style.sprite).toBeUndefined();
      expect(JSON.stringify(style).match(ADDRESS)).toEqual([BACKGROUND.tiles]);
    });

    it("writes the towns in the typeface and the tick size of the theme", () => {
      const towns = style.layers.find((layer) => layer.id === "towns");

      expect(towns?.type === "symbol" && towns.layout).toMatchObject({
        "text-font": ["Onest", "system-ui", "sans-serif"],
        "text-size": theme.scale.textStyles.tick.sizePx,
      });
    });
  },
);

describe("the map style", () => {
  const [theme] = themeRegistry.themes;
  if (theme === undefined) {
    throw new Error("No theme is registered");
  }

  it("draws the track above the map, the places above the track, and the towns last, beside the places", () => {
    expect(
      layerIds(routeMapStyle({ background: BACKGROUND, ...ROUTE }, theme)),
    ).toEqual([
      "ground",
      "green",
      "water",
      "waterways",
      "minor-roads",
      "major-roads",
      "highways",
      "track-casing",
      "track",
      "places",
      "towns",
      "room-for-places",
    ]);
  });

  it("keeps to the zooms and the bounds of the file", () => {
    expect(
      routeMapStyle({ background: BACKGROUND, ...ROUTE }, theme).sources[
        "region"
      ],
    ).toMatchObject({
      minzoom: 0,
      maxzoom: 12,
      bounds: [172, -43.85, 173.1, -43.1],
    });
  });

  it("draws the route on the plain ground without a background", () => {
    const style = routeMapStyle({ background: null, ...ROUTE }, theme);

    expect(layerIds(style)).toEqual([
      "ground",
      "track-casing",
      "track",
      "places",
    ]);
    expect(Object.keys(style.sources)).toEqual(["track", "places"]);
    expect(JSON.stringify(style)).toContain(
      "[[172.57,-43.58],[172.68,-43.55]]",
    );
  });
});
