import { describe, expect, it } from "vitest";
import { isInvalidInputError } from "../invalid-input-error.js";
import type { MapTileAddress } from "../../domain/road/map-tile.js";
import { GetRoadMapTile } from "./get-road-map-tile.js";
import type { RoadMapArchive, RoadMapTile } from "./road-map-archive.js";

const TILE: RoadMapTile = {
  bytes: new Uint8Array([1, 2, 3]),
  encoding: "identity",
};

class ScriptedArchive implements RoadMapArchive {
  readonly asked: MapTileAddress[] = [];

  constructor(
    private readonly installed: boolean,
    private readonly found: RoadMapTile | null = TILE,
  ) {}

  describe() {
    return Promise.resolve(
      this.installed
        ? {
            version: "v1",
            minZoom: 2,
            maxZoom: 5,
            bounds: { west: 172, south: -44, east: 173, north: -43 },
          }
        : null,
    );
  }

  tile(address: MapTileAddress) {
    this.asked.push(address);
    return Promise.resolve(this.found);
  }
}

describe("GetRoadMapTile", () => {
  it("answers a tile with the version of the map", async () => {
    const archive = new ScriptedArchive(true);

    expect(
      await new GetRoadMapTile(archive).execute({ z: 5, x: 31, y: 0 }),
    ).toEqual({ state: "tile", version: "v1", tile: TILE });
    expect(archive.asked).toEqual([{ z: 5, x: 31, y: 0 }]);
  });

  it("says when the region holds no such tile, and when no map is installed", async () => {
    const address = { z: 3, x: 1, y: 1 };

    expect(
      await new GetRoadMapTile(new ScriptedArchive(true, null)).execute(
        address,
      ),
    ).toEqual({ state: "no_tile", version: "v1" });
    expect(
      await new GetRoadMapTile(new ScriptedArchive(false)).execute(address),
    ).toEqual({ state: "missing_map" });
  });

  it.each([
    ["a zoom under the map", { z: 1, x: 0, y: 0 }, "z"],
    ["a zoom over the map", { z: 6, x: 0, y: 0 }, "z"],
    ["a column off the grid", { z: 2, x: 4, y: 0 }, "x"],
    ["a row off the grid", { z: 2, x: 0, y: 4 }, "y"],
  ])("refuses %s without reading the file", async (_, address, path) => {
    const archive = new ScriptedArchive(true);

    const refusal: unknown = await new GetRoadMapTile(archive)
      .execute(address)
      .catch((error: unknown) => error);

    expect(isInvalidInputError(refusal) && refusal.issues[0]?.path).toEqual([
      path,
    ]);
    expect(archive.asked).toEqual([]);
  });
});
