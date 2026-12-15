import { describe, expect, it } from "vitest";
import { roadMapTilesAddress } from "./road-endpoints";

describe("roadMapTilesAddress", () => {
  it("is an address of LifeOS that carries the version of the map", () => {
    expect(roadMapTilesAddress("2k9-mabc", "http://lifeos.test")).toBe(
      "http://lifeos.test/api/road/map/tiles/{z}/{x}/{y}?version=2k9-mabc",
    );
  });
});
