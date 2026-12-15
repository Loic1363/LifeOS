import { type FileHandle, open } from "node:fs/promises";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import type {
  RoadMapArchive,
  RoadMapDescription,
  RoadMapTile,
} from "../../application/road-map/road-map-archive.js";
import type { RoadLog } from "../../application/road/road-source.js";
import type { MapTileAddress } from "../../domain/road/map-tile.js";
import {
  type DirectoryEntry,
  entryHolding,
  readDirectory,
} from "./archive-directory.js";
import {
  type ArchiveCompression,
  type ArchiveHeader,
  HEADER_LENGTH,
  UnreadableArchive,
  readArchiveHeader,
} from "./archive-header.js";
import { tileIdOf } from "./tile-id.js";

const unzip = promisify(gunzip);

export const DIRECTORIES_KEPT = 64;
const MOST_DIRECTORY_BYTES = 16 * 1024 * 1024;
const MOST_TILE_BYTES = 16 * 1024 * 1024;
const DEEPEST_DIRECTORY = 4;
const VERSION_RADIX = 36;

interface OpenedArchive {
  readonly version: string;
  readonly header: ArchiveHeader;
  readonly directories: Map<number, readonly DirectoryEntry[]>;
}

type Opening =
  | { readonly version: string; readonly archive: OpenedArchive }
  | { readonly version: string; readonly archive: null };

async function bytesAt(
  file: FileHandle,
  offset: number,
  length: number,
  most: number,
): Promise<Buffer> {
  if (length > most) {
    throw new UnreadableArchive("a part of it is too large");
  }
  const bytes = Buffer.alloc(length);
  const { bytesRead } = await file.read(bytes, 0, length, offset);
  if (bytesRead < length) {
    throw new UnreadableArchive("it is cut short");
  }
  return bytes;
}

async function unpacked(
  bytes: Buffer,
  compression: ArchiveCompression,
): Promise<Buffer> {
  if (compression === "none") {
    return bytes;
  }
  try {
    return await unzip(bytes, { maxOutputLength: MOST_DIRECTORY_BYTES });
  } catch {
    throw new UnreadableArchive("a directory cannot be unpacked");
  }
}

function reasonOf(error: unknown): string {
  return error instanceof UnreadableArchive
    ? error.message
    : "it could not be read";
}

function isAbsent(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error.code === "ENOENT" || error.code === "ENOTDIR")
  );
}

export class FileRoadMapArchive implements RoadMapArchive {
  private opening: Opening | null = null;

  constructor(
    private readonly path: string,
    private readonly log: RoadLog,
  ) {}

  async describe(): Promise<RoadMapDescription | null> {
    return this.reading((_, { version, header }) =>
      Promise.resolve({
        version,
        minZoom: header.minZoom,
        maxZoom: header.maxZoom,
        bounds: {
          west: header.west,
          south: header.south,
          east: header.east,
          north: header.north,
        },
      }),
    );
  }

  async tile(address: MapTileAddress): Promise<RoadMapTile | null> {
    return this.reading(async (file, archive) => {
      const entry = await this.entryOf(file, archive, tileIdOf(address));
      return entry === null
        ? null
        : {
            bytes: await bytesAt(
              file,
              archive.header.tilesOffset + entry.offset,
              entry.length,
              MOST_TILE_BYTES,
            ),
            encoding:
              archive.header.tileCompression === "gzip" ? "gzip" : "identity",
          };
    });
  }

  private async reading<T>(
    read: (file: FileHandle, archive: OpenedArchive) => Promise<T>,
  ): Promise<T | null> {
    let file: FileHandle | null = null;
    try {
      file = await open(this.path, "r");
      const archive = await this.opened(file);
      return archive === null ? null : await read(file, archive);
    } catch (error) {
      if (!isAbsent(error)) {
        this.log.warn(`Map file: ${reasonOf(error)}`);
      }
      return null;
    } finally {
      await file?.close();
    }
  }

  private async opened(file: FileHandle): Promise<OpenedArchive | null> {
    const { size, mtimeMs } = await file.stat();
    const version = `${size.toString(VERSION_RADIX)}-${Math.floor(mtimeMs).toString(VERSION_RADIX)}`;
    if (this.opening?.version === version) {
      return this.opening.archive;
    }
    try {
      const header = readArchiveHeader(
        await bytesAt(file, 0, HEADER_LENGTH, HEADER_LENGTH),
      );
      const archive = { version, header, directories: new Map() };
      await this.directoryAt(
        file,
        archive,
        header.rootOffset,
        header.rootLength,
      );
      this.opening = { version, archive };
      return archive;
    } catch (error) {
      if (error instanceof UnreadableArchive) {
        this.opening = { version, archive: null };
      }
      throw error;
    }
  }

  private async entryOf(
    file: FileHandle,
    archive: OpenedArchive,
    tileId: number,
  ): Promise<DirectoryEntry | null> {
    const { header } = archive;
    let offset = header.rootOffset;
    let length = header.rootLength;
    for (let depth = 0; depth < DEEPEST_DIRECTORY; depth += 1) {
      const entry = entryHolding(
        await this.directoryAt(file, archive, offset, length),
        tileId,
      );
      if (entry === null || entry.runLength > 0) {
        return entry;
      }
      offset = header.leavesOffset + entry.offset;
      length = entry.length;
    }
    throw new UnreadableArchive("its directories are too deep");
  }

  private async directoryAt(
    file: FileHandle,
    archive: OpenedArchive,
    offset: number,
    length: number,
  ): Promise<readonly DirectoryEntry[]> {
    const { directories, header } = archive;
    const kept = directories.get(offset);
    if (kept !== undefined) {
      directories.delete(offset);
      directories.set(offset, kept);
      return kept;
    }
    const entries = readDirectory(
      await unpacked(
        await bytesAt(file, offset, length, MOST_DIRECTORY_BYTES),
        header.directoryCompression,
      ),
    );
    directories.set(offset, entries);
    for (const oldest of directories.keys()) {
      if (directories.size <= DIRECTORIES_KEPT) {
        break;
      }
      directories.delete(oldest);
    }
    return entries;
  }
}

export const NO_ROAD_MAP: RoadMapArchive = {
  describe: () => Promise.resolve(null),
  tile: () => Promise.resolve(null),
};
