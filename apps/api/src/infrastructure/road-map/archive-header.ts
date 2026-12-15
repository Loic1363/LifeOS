export const HEADER_LENGTH = 127;

export type ArchiveCompression = "none" | "gzip";

export interface ArchiveHeader {
  readonly rootOffset: number;
  readonly rootLength: number;
  readonly leavesOffset: number;
  readonly tilesOffset: number;
  readonly directoryCompression: ArchiveCompression;
  readonly tileCompression: ArchiveCompression;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export class UnreadableArchive extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "UnreadableArchive";
  }
}

const MAGIC = "PMTiles";
const SUPPORTED_VERSION = 3;
const VECTOR_TILES = 1;
const COMPRESSIONS: Readonly<Record<number, ArchiveCompression>> = {
  1: "none",
  2: "gzip",
};
const DEGREE_PARTS = 10_000_000;
const HIGHEST_ZOOM = 22;

const AT = {
  version: 7,
  rootOffset: 8,
  rootLength: 16,
  leavesOffset: 40,
  tilesOffset: 56,
  directoryCompression: 97,
  tileCompression: 98,
  tileType: 99,
  minZoom: 100,
  maxZoom: 101,
  west: 102,
  south: 106,
  east: 110,
  north: 114,
} as const;

function positionAt(bytes: Buffer, offset: number): number {
  const value = Number(bytes.readBigUInt64LE(offset));
  if (!Number.isSafeInteger(value)) {
    throw new UnreadableArchive("a position is out of range");
  }
  return value;
}

function compressionAt(bytes: Buffer, offset: number): ArchiveCompression {
  const compression = COMPRESSIONS[bytes.readUInt8(offset)];
  if (compression === undefined) {
    throw new UnreadableArchive("its compression is not supported");
  }
  return compression;
}

function degreesAt(bytes: Buffer, offset: number): number {
  return bytes.readInt32LE(offset) / DEGREE_PARTS;
}

export function readArchiveHeader(bytes: Buffer): ArchiveHeader {
  if (
    bytes.length < HEADER_LENGTH ||
    bytes.toString("latin1", 0, MAGIC.length) !== MAGIC
  ) {
    throw new UnreadableArchive("it is not a PMTiles file");
  }
  if (bytes.readUInt8(AT.version) !== SUPPORTED_VERSION) {
    throw new UnreadableArchive("it is not of PMTiles version 3");
  }
  if (bytes.readUInt8(AT.tileType) !== VECTOR_TILES) {
    throw new UnreadableArchive("it does not hold vector tiles");
  }
  const minZoom = bytes.readUInt8(AT.minZoom);
  const maxZoom = bytes.readUInt8(AT.maxZoom);
  if (minZoom > maxZoom || maxZoom > HIGHEST_ZOOM) {
    throw new UnreadableArchive("its zooms are out of range");
  }
  return {
    rootOffset: positionAt(bytes, AT.rootOffset),
    rootLength: positionAt(bytes, AT.rootLength),
    leavesOffset: positionAt(bytes, AT.leavesOffset),
    tilesOffset: positionAt(bytes, AT.tilesOffset),
    directoryCompression: compressionAt(bytes, AT.directoryCompression),
    tileCompression: compressionAt(bytes, AT.tileCompression),
    minZoom,
    maxZoom,
    west: degreesAt(bytes, AT.west),
    south: degreesAt(bytes, AT.south),
    east: degreesAt(bytes, AT.east),
    north: degreesAt(bytes, AT.north),
  };
}
