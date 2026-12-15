import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadRoadMapConfiguration } from "./road-map-configuration.js";

describe("loadRoadMapConfiguration", () => {
  it("has no file when the variable is missing or empty", () => {
    expect(loadRoadMapConfiguration({})).toEqual({ file: null });
    expect(loadRoadMapConfiguration({ ROAD_MAP_FILE: " " })).toEqual({
      file: null,
    });
  });

  it("reads the file from the repository root, or as it is when absolute", () => {
    const root = resolve("somewhere");
    const absolute = resolve("elsewhere", "region.pmtiles");

    expect(
      loadRoadMapConfiguration({ ROAD_MAP_FILE: "maps/region.pmtiles" }, root),
    ).toEqual({ file: resolve(root, "maps/region.pmtiles") });
    expect(loadRoadMapConfiguration({ ROAD_MAP_FILE: absolute }, root)).toEqual(
      { file: absolute },
    );
  });
});
