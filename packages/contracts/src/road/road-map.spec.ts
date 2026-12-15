import { describe, expect, it } from "vitest";
import {
  ROAD_MAP_STATES,
  roadMapResponseSchema,
  roadMapTilePathSchema,
  roadMapTileQuerySchema,
} from "./road-map.js";

const INSTALLED = {
  state: "installed",
  version: "2k9-mabc12",
  minZoom: 0,
  maxZoom: 12,
  bounds: { west: 172, south: -43.85, east: 173.1, north: -43.1 },
};

describe("the road map", () => {
  it("is installed with its zooms and bounds, or missing", () => {
    expect(ROAD_MAP_STATES).toEqual(["installed", "missing"]);
    expect(roadMapResponseSchema.parse(INSTALLED)).toEqual(INSTALLED);
    expect(roadMapResponseSchema.parse({ state: "missing" })).toEqual({
      state: "missing",
    });
  });

  it.each([
    ["a path of the server", { path: "/map/region.pmtiles" }],
    ["a zoom past the highest", { maxZoom: 23 }],
    ["a bound off the globe", { bounds: { ...INSTALLED.bounds, west: -181 } }],
    ["a version that is not plain", { version: "../region" }],
  ])("refuses %s", (_, change) => {
    expect(
      roadMapResponseSchema.safeParse({ ...INSTALLED, ...change }).success,
    ).toBe(false);
  });
});

describe("the address of a tile", () => {
  it("holds three whole numbers", () => {
    expect(roadMapTilePathSchema.parse({ z: "12", x: "4010", y: "0" })).toEqual(
      { z: "12", x: "4010", y: "0" },
    );
  });

  it.each(["-1", "1.5", "01", "", "a", "1e3", "../1", "123456789"])(
    "refuses %j",
    (text) => {
      expect(
        roadMapTilePathSchema.safeParse({ z: "1", x: text, y: "1" }).success,
      ).toBe(false);
    },
  );

  it("may carry the version of the map and nothing else", () => {
    expect(roadMapTileQuerySchema.parse({})).toEqual({});
    expect(roadMapTileQuerySchema.parse({ version: "2k9-1" })).toEqual({
      version: "2k9-1",
    });
    expect(
      roadMapTileQuerySchema.safeParse({ file: "/etc/passwd" }).success,
    ).toBe(false);
  });
});
