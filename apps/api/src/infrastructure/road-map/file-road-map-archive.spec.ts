import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type MapFolder, createMapFolder } from "../../../test/map-folder.js";
import {
  SYNTHETIC_BOUNDS,
  type SyntheticTile,
  syntheticMapArchive,
} from "../../../test/synthetic-map-archive.js";
import type { RoadMapTile } from "../../application/road-map/road-map-archive.js";
import {
  DIRECTORIES_KEPT,
  FileRoadMapArchive,
  NO_ROAD_MAP,
} from "./file-road-map-archive.js";

const TILES: readonly SyntheticTile[] = [
  { z: 0, x: 0, y: 0, content: "the globe" },
  { z: 1, x: 1, y: 1, content: "the south east" },
  { z: 2, x: 3, y: 2, content: "nearer" },
  { z: 2, x: 0, y: 0, content: "far away" },
];

let folder: MapFolder;
let warnings: string[];

beforeEach(async () => {
  folder = await createMapFolder();
  warnings = [];
});

afterEach(async () => {
  await folder.remove();
});

function archiveAt(path: string = folder.file): FileRoadMapArchive {
  return new FileRoadMapArchive(path, {
    warn: (message) => warnings.push(message),
  });
}

function textOf(tile: RoadMapTile | null): string | null {
  if (tile === null) {
    return null;
  }
  return Buffer.from(
    tile.encoding === "gzip" ? gunzipSync(tile.bytes) : tile.bytes,
  ).toString();
}

describe("FileRoadMapArchive", () => {
  it("describes the zooms and the bounds of the file, never its path", async () => {
    await folder.write(syntheticMapArchive({ tiles: TILES }));

    const map = await archiveAt().describe();

    expect(map).toMatchObject({
      minZoom: 0,
      maxZoom: 2,
      bounds: SYNTHETIC_BOUNDS,
    });
    expect(map?.version).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
    expect(JSON.stringify(map)).not.toContain("region");
  });

  it.each([
    ["compressed", { compressed: true }],
    ["plain", { compressed: false }],
    ["with leaf directories", { leafSize: 2 }],
  ])("reads every tile of a %s file", async (_, shape) => {
    await folder.write(syntheticMapArchive({ tiles: TILES, ...shape }));
    const archive = archiveAt();

    for (const tile of TILES) {
      expect(textOf(await archive.tile(tile))).toBe(tile.content);
    }
    expect(await archive.tile({ z: 2, x: 1, y: 1 })).toBeNull();
    expect(warnings).toEqual([]);
  });

  it("gives one content to a run of tiles", async () => {
    await folder.write(
      syntheticMapArchive({
        tiles: [{ z: 1, x: 0, y: 0, content: "sea", repeated: 3 }],
      }),
    );
    const archive = archiveAt();

    expect(textOf(await archive.tile({ z: 1, x: 0, y: 1 }))).toBe("sea");
    expect(textOf(await archive.tile({ z: 1, x: 1, y: 1 }))).toBe("sea");
    expect(await archive.tile({ z: 1, x: 1, y: 0 })).toBeNull();
    expect(await archive.tile({ z: 0, x: 0, y: 0 })).toBeNull();
  });

  it("still reads every tile once it has seen more directories than it keeps", async () => {
    const side = 16;
    const tiles = Array.from({ length: side * side }, (_, index) => ({
      z: 4,
      x: index % side,
      y: Math.floor(index / side),
      content: `tile ${String(index)}`,
    }));
    await folder.write(syntheticMapArchive({ tiles, maxZoom: 4, leafSize: 2 }));
    const archive = archiveAt();

    expect(tiles.length / 2).toBeGreaterThan(DIRECTORIES_KEPT);
    for (const tile of [...tiles, ...tiles.slice(0, 4)]) {
      expect(textOf(await archive.tile(tile))).toBe(tile.content);
    }
  });

  it("notices a newer file without a restart, with a new version", async () => {
    const archive = archiveAt();
    expect(await archive.describe()).toBeNull();

    await folder.write(syntheticMapArchive({ tiles: TILES }));
    const first = await archive.describe();
    await folder.write(
      syntheticMapArchive({
        tiles: [{ z: 0, x: 0, y: 0, content: "a newer and longer globe" }],
        maxZoom: 1,
      }),
    );
    const second = await archive.describe();

    expect(second?.maxZoom).toBe(1);
    expect(second?.version).not.toBe(first?.version);
    expect(textOf(await archive.tile({ z: 0, x: 0, y: 0 }))).toBe(
      "a newer and longer globe",
    );
  });

  it("answers nothing, without a warning, when the file or its folder is missing", async () => {
    for (const path of [
      folder.file,
      join(folder.path, "no-folder", "region.pmtiles"),
    ]) {
      const archive = archiveAt(path);
      expect(await archive.describe()).toBeNull();
      expect(await archive.tile({ z: 0, x: 0, y: 0 })).toBeNull();
    }
    expect(warnings).toEqual([]);
  });

  it.each([
    ["another kind of file", Buffer.from("not a map".repeat(40))],
    ["an empty file", Buffer.alloc(0)],
    [
      "a file cut short",
      syntheticMapArchive({ tiles: TILES }).subarray(0, 140),
    ],
    [
      "a directory that cannot be unpacked",
      (() => {
        const bytes = syntheticMapArchive({ tiles: TILES });
        bytes.fill(7, 127, 137);
        return bytes;
      })(),
    ],
    [
      "pictures in place of vector tiles",
      (() => {
        const bytes = syntheticMapArchive({ tiles: TILES });
        bytes.writeUInt8(2, 99);
        return bytes;
      })(),
    ],
  ])("answers nothing for %s, and warns once", async (_, bytes) => {
    await folder.write(bytes);
    const archive = archiveAt();

    expect(await archive.describe()).toBeNull();
    expect(await archive.describe()).toBeNull();
    expect(await archive.tile({ z: 0, x: 0, y: 0 })).toBeNull();
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/^Map file: /);
    expect(warnings[0]).not.toContain(folder.path);
  });

  it("never names the tile in a warning", async () => {
    const whole = syntheticMapArchive({ tiles: TILES });
    await folder.write(whole.subarray(0, whole.length - 1));

    expect(await archiveAt().tile({ z: 2, x: 3, y: 2 })).toBeNull();
    expect(warnings).toEqual(["Map file: it is cut short"]);
  });
});

describe("no map", () => {
  it("has no description and no tile", async () => {
    expect(await NO_ROAD_MAP.describe()).toBeNull();
    expect(await NO_ROAD_MAP.tile({ z: 0, x: 0, y: 0 })).toBeNull();
  });
});
