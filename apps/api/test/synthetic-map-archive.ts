import { gzipSync } from "node:zlib";
import type { MapTileAddress } from "../src/domain/road/map-tile.js";
import { tileIdOf } from "../src/infrastructure/road-map/tile-id.js";

export interface SyntheticTile extends MapTileAddress {
  readonly content: string;
  readonly repeated?: number;
}

export interface SyntheticArchiveParts {
  readonly tiles: readonly SyntheticTile[];
  readonly minZoom?: number;
  readonly maxZoom?: number;
  readonly compressed?: boolean;
  readonly leafSize?: number;
}

interface Entry {
  readonly tileId: number;
  readonly offset: number;
  readonly length: number;
  readonly runLength: number;
}

export const SYNTHETIC_BOUNDS = {
  west: 172,
  south: -43.85,
  east: 173.1,
  north: -43.1,
} as const;

const HEADER_LENGTH = 127;
const DEGREE_PARTS = 10_000_000;

function variableWidth(value: number): number[] {
  const bytes: number[] = [];
  let rest = value;
  while (rest >= 128) {
    bytes.push((rest % 128) + 128);
    rest = Math.floor(rest / 128);
  }
  bytes.push(rest);
  return bytes;
}

function directoryOf(entries: readonly Entry[]): Buffer {
  return Buffer.from([
    ...variableWidth(entries.length),
    ...entries.flatMap((entry, index) =>
      variableWidth(entry.tileId - (entries[index - 1]?.tileId ?? 0)),
    ),
    ...entries.flatMap((entry) => variableWidth(entry.runLength)),
    ...entries.flatMap((entry) => variableWidth(entry.length)),
    ...entries.flatMap((entry, index) => {
      const previous = entries[index - 1];
      const follows =
        previous !== undefined &&
        previous.offset + previous.length === entry.offset;
      return variableWidth(follows ? 0 : entry.offset + 1);
    }),
  ]);
}

function inGroups<T>(items: readonly T[], size: number): (readonly T[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

export function syntheticMapArchive({
  tiles,
  minZoom = 0,
  maxZoom = 2,
  compressed = true,
  leafSize,
}: SyntheticArchiveParts): Buffer {
  const packed = (bytes: Buffer): Buffer =>
    compressed ? gzipSync(bytes) : bytes;
  const contents: Buffer[] = [];
  let written = 0;
  const entries = [...tiles]
    .sort((left, right) => tileIdOf(left) - tileIdOf(right))
    .map((tile): Entry => {
      const content = packed(Buffer.from(tile.content));
      const offset = written;
      contents.push(content);
      written += content.length;
      return {
        tileId: tileIdOf(tile),
        offset,
        length: content.length,
        runLength: tile.repeated ?? 1,
      };
    });
  const leaves: Buffer[] = [];
  let leavesWritten = 0;
  const rootEntries =
    leafSize === undefined
      ? entries
      : inGroups(entries, leafSize).map((group): Entry => {
          const leaf = packed(directoryOf(group));
          const offset = leavesWritten;
          leaves.push(leaf);
          leavesWritten += leaf.length;
          return {
            tileId: group[0]?.tileId ?? 0,
            offset,
            length: leaf.length,
            runLength: 0,
          };
        });
  const root = packed(directoryOf(rootEntries));
  const metadata = packed(Buffer.from("{}"));
  const metadataOffset = HEADER_LENGTH + root.length;
  const leavesOffset = metadataOffset + metadata.length;
  const tilesOffset = leavesOffset + leavesWritten;

  const header = Buffer.alloc(HEADER_LENGTH);
  header.write("PMTiles", 0, "latin1");
  header.writeUInt8(3, 7);
  [
    HEADER_LENGTH,
    root.length,
    metadataOffset,
    metadata.length,
    leavesOffset,
    leavesWritten,
    tilesOffset,
    written,
    tiles.length,
    entries.length,
    contents.length,
  ].forEach((value, index) => {
    header.writeBigUInt64LE(BigInt(value), 8 + index * 8);
  });
  const compression = compressed ? 2 : 1;
  header.writeUInt8(1, 96);
  header.writeUInt8(compression, 97);
  header.writeUInt8(compression, 98);
  header.writeUInt8(1, 99);
  header.writeUInt8(minZoom, 100);
  header.writeUInt8(maxZoom, 101);
  const { west, south, east, north } = SYNTHETIC_BOUNDS;
  [west, south, east, north].forEach((degrees, index) => {
    header.writeInt32LE(Math.round(degrees * DEGREE_PARTS), 102 + index * 4);
  });
  return Buffer.concat([header, root, metadata, ...leaves, ...contents]);
}
