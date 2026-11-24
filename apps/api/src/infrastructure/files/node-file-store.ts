import {
  type BigIntStats,
  type Dirent,
  type Stats,
  type WriteStream,
  constants,
  createReadStream,
  createWriteStream,
  realpath as realpathWithCallback,
} from "node:fs";
import {
  copyFile,
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  statfs,
  writeFile,
} from "node:fs/promises";
import { once } from "node:events";
import nodePath from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import type { Clock } from "../../application/clock.js";
import { UPLOAD_TOO_LARGE_MESSAGE } from "../../application/files/change-files.js";
import type {
  ContentSlice,
  DriveSpace,
  FileStore,
  StoredEntry,
  StoredName,
} from "../../application/files/file-store.js";
import {
  fileNotFound,
  isFilesError,
  tooLarge,
} from "../../application/files/files-error.js";

function isFilesUnreachable(error: unknown): boolean {
  return isFilesError(error) && error.refusal === "unreachable";
}
import {
  entryNameFault,
  isTrashFolderName,
} from "../../domain/files/entry-name.js";
import {
  nameCaseOf,
  probeNameOf,
  swappedCase,
} from "../../domain/files/name-case.js";
import {
  type NameCase,
  type RelativePath,
  childPath,
  locate,
  nameOf,
  staysInside,
} from "../../domain/files/relative-path.js";
import { DriveReachability } from "./drive-reachability.js";
import {
  isMissing,
  isTaken,
  isUnreachableCode,
  translated,
} from "./file-system-errors.js";
import { isTimeLimitError, withTimeLimit } from "./time-limit.js";

type NodePath = typeof nodePath;

const realpath = promisify(realpathWithCallback);

export const DEFAULT_CALL_LIMIT_MS = 5000;
export const DEFAULT_UNREACHABLE_WINDOW_MS = 10_000;
export const FINISHING_LIMIT_MS = 10 * 60_000;

const STATS_AT_ONCE = 16;
const TRASH_DEPTH_MIN = 2;

export interface NodeFileStoreOptions {
  readonly callLimitMs?: number;
  readonly finishingLimitMs?: number;
  readonly unreachableWindowMs?: number;
  readonly path?: NodePath;
  readonly onSlowFinish?: (name: string, durationMs: number) => void;
}

const PLATFORMS_IGNORING_CASE: readonly string[] = ["win32", "darwin"];

export function nameCaseOfPlatform(platform: string): NameCase {
  return PLATFORMS_IGNORING_CASE.includes(platform) ? "ignored" : "significant";
}

async function mapAtMost<Item, Result>(
  items: readonly Item[],
  atOnce: number,
  work: (item: Item) => Promise<Result>,
): Promise<Result[]> {
  const results = new Array<Result>(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    for (let index = next++; index < items.length; index = next++) {
      const item = items[index];
      if (item !== undefined) {
        results[index] = await work(item);
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(atOnce, items.length) }, worker),
  );
  return results;
}

async function closed(stream: WriteStream): Promise<void> {
  if (!stream.closed) {
    await once(stream, "close").catch(() => undefined);
  }
}

function isSameFile(first: BigIntStats, second: BigIntStats): boolean {
  return (
    first.ino !== 0n && first.ino === second.ino && first.dev === second.dev
  );
}

export class NodeFileStore implements FileStore {
  private readonly reachability: DriveReachability;
  private readonly callLimitMs: number;
  private readonly finishingLimitMs: number;
  private readonly onSlowFinish: (name: string, durationMs: number) => void;
  private readonly path: NodePath;
  private renaming: Promise<unknown> = Promise.resolve();
  private nameCaseOfDrive: Promise<NameCase> | null = null;

  constructor(
    private readonly root: string,
    clock: Clock,
    options: NodeFileStoreOptions = {},
  ) {
    this.callLimitMs = options.callLimitMs ?? DEFAULT_CALL_LIMIT_MS;
    this.finishingLimitMs = options.finishingLimitMs ?? FINISHING_LIMIT_MS;
    this.onSlowFinish = options.onSlowFinish ?? (() => undefined);
    this.path = options.path ?? nodePath;
    this.reachability = new DriveReachability(
      clock,
      options.unreachableWindowMs ?? DEFAULT_UNREACHABLE_WINDOW_MS,
    );
  }

  private async call<T>(
    work: () => Promise<T>,
    limitMs: number = this.callLimitMs,
  ): Promise<T> {
    try {
      return await withTimeLimit(work(), limitMs);
    } catch (error) {
      if (isTimeLimitError(error) || isUnreachableCode(error)) {
        throw this.reachability.markUnreachable();
      }
      throw error;
    }
  }

  async nameCase(): Promise<NameCase> {
    this.nameCaseOfDrive ??= this.probedNameCase().catch((error: unknown) => {
      this.nameCaseOfDrive = null;
      throw error;
    });
    return this.nameCaseOfDrive;
  }

  private async nameCaseIn(folder: string): Promise<NameCase | null> {
    const names = await this.call(() => readdir(folder)).catch(() => null);
    const name = names === null ? null : probeNameOf(names);
    if (names === null || name === null) {
      return null;
    }
    const swapped = swappedCase(name);
    const swappedOpens = await this.call(() =>
      lstat(this.path.join(folder, swapped)),
    ).then(
      () => true,
      (error: unknown) => {
        if (isMissing(error)) {
          return false;
        }
        throw error;
      },
    );
    return nameCaseOf({ swappedOpens, swappedListed: names.includes(swapped) });
  }

  private async probedNameCase(): Promise<NameCase> {
    await this.reachable();
    const realRoot = await this.call(() => realpath(this.root));
    return (
      (await this.nameCaseIn(realRoot)) ??
      (await this.nameCaseIn(this.path.dirname(realRoot))) ??
      nameCaseOfPlatform(process.platform)
    );
  }

  private async reachable(limitMs: number = this.callLimitMs): Promise<void> {
    this.reachability.refuseWhileUnreachable();
    const rootIsFolder = await withTimeLimit(stat(this.root), limitMs).then(
      (root) => root.isDirectory(),
      () => false,
    );
    if (!rootIsFolder) {
      throw this.reachability.markUnreachable();
    }
  }

  private async realOfNearestExisting(
    absolute: string,
    limitMs: number,
  ): Promise<string> {
    try {
      return await this.call(() => realpath(absolute), limitMs);
    } catch (error) {
      if (!isMissing(error)) {
        throw error;
      }
    }
    const dangling = await this.call(() => lstat(absolute), limitMs).then(
      () => true,
      () => false,
    );
    const parent = this.path.dirname(absolute);
    if (dangling || parent === absolute) {
      throw fileNotFound();
    }
    return this.realOfNearestExisting(parent, limitMs);
  }

  private async contained(
    path: RelativePath,
    limitMs: number = this.callLimitMs,
  ): Promise<string> {
    const absolute = locate(this.root, path, this.path);
    if (absolute === null) {
      throw fileNotFound();
    }
    const [realRoot, real] = await Promise.all([
      this.call(() => realpath(this.root), limitMs),
      this.realOfNearestExisting(absolute, limitMs),
    ]);
    if (!staysInside(realRoot, real, this.path)) {
      throw fileNotFound();
    }
    return absolute;
  }

  private stored(path: RelativePath, stats: Stats): StoredEntry {
    return {
      name: nameOf(path),
      path,
      folder: stats.isDirectory(),
      size: stats.isDirectory() ? null : stats.size,
      modifiedAt: new Date(Math.round(stats.mtimeMs)),
    };
  }

  private async statsOrNull(
    absolute: string,
    limitMs: number = this.callLimitMs,
  ): Promise<Stats | null> {
    try {
      const stats = await this.call(() => stat(absolute), limitMs);
      return stats.isDirectory() || stats.isFile() ? stats : null;
    } catch (error) {
      if (isMissing(error)) {
        return null;
      }
      throw translated(error);
    }
  }

  async entry(path: RelativePath): Promise<StoredEntry | null> {
    await this.reachable();
    try {
      const stats = await this.statsOrNull(await this.contained(path));
      return stats === null ? null : this.stored(path, stats);
    } catch (error) {
      if (isFilesError(error) && error.refusal === "not_found") {
        return null;
      }
      throw error;
    }
  }

  private async direntsOf(folder: RelativePath): Promise<{
    readonly absolute: string;
    readonly dirents: readonly Dirent[];
  }> {
    await this.reachable();
    const absolute = await this.contained(folder);
    try {
      const dirents = await this.call(() =>
        readdir(absolute, { withFileTypes: true }),
      );
      return {
        absolute,
        dirents: dirents.filter(
          (dirent) => entryNameFault(dirent.name) === null,
        ),
      };
    } catch (error) {
      throw translated(error);
    }
  }

  private async listed(
    path: RelativePath,
    absolute: string,
    dirent: Dirent,
    realRoot: string,
  ): Promise<StoredEntry | null> {
    try {
      if (dirent.isSymbolicLink()) {
        const real = await this.call(() => realpath(absolute));
        if (!staysInside(realRoot, real, this.path)) {
          return null;
        }
      }
      const stats = await this.statsOrNull(absolute);
      return stats === null ? null : this.stored(path, stats);
    } catch (error) {
      if (isFilesError(error) && error.refusal === "unreachable") {
        throw error;
      }
      return null;
    }
  }

  async list(folder: RelativePath): Promise<readonly StoredEntry[]> {
    const { absolute, dirents } = await this.direntsOf(folder);
    const realRoot = await this.call(() => realpath(this.root));
    const entries = await mapAtMost(dirents, STATS_AT_ONCE, (dirent) =>
      this.listed(
        childPath(folder, dirent.name),
        this.path.join(absolute, dirent.name),
        dirent,
        realRoot,
      ),
    );
    return entries.filter((entry) => entry !== null);
  }

  async names(folder: RelativePath): Promise<readonly StoredName[]> {
    const { dirents } = await this.direntsOf(folder);
    return dirents.flatMap((dirent): StoredName[] => {
      if (dirent.isSymbolicLink()) {
        return [{ name: dirent.name, kind: "link" }];
      }
      if (dirent.isDirectory()) {
        return [{ name: dirent.name, kind: "folder" }];
      }
      return dirent.isFile() ? [{ name: dirent.name, kind: "file" }] : [];
    });
  }

  async space(): Promise<DriveSpace | null> {
    await this.reachable();
    try {
      const drive = await withTimeLimit(statfs(this.root), this.callLimitMs);
      return {
        freeBytes: drive.bavail * drive.bsize,
        totalBytes: drive.blocks * drive.bsize,
      };
    } catch {
      return null;
    }
  }

  async createFolder(path: RelativePath): Promise<boolean> {
    await this.reachable();
    const absolute = await this.contained(path);
    try {
      await this.call(() => mkdir(absolute));
      return true;
    } catch (error) {
      if (isTaken(error)) {
        return false;
      }
      throw translated(error);
    }
  }

  async ensureFolder(path: RelativePath): Promise<void> {
    await this.reachable();
    const absolute = await this.contained(path);
    try {
      await this.call(() => mkdir(absolute, { recursive: true }));
    } catch (error) {
      throw translated(error);
    }
  }

  private oneRenameAtATime<T>(work: () => Promise<T>): Promise<T> {
    const current = this.renaming.then(work);
    this.renaming = current.catch(() => undefined);
    return current;
  }

  private async bigStatsOrNull(
    absolute: string,
    limitMs: number,
  ): Promise<BigIntStats | null> {
    try {
      return await this.call(() => lstat(absolute, { bigint: true }), limitMs);
    } catch (error) {
      if (isMissing(error)) {
        return null;
      }
      throw translated(error);
    }
  }

  private async reserveFileName(
    absolute: string,
    limitMs: number,
  ): Promise<boolean> {
    try {
      const handle = await this.call(() => open(absolute, "wx"), limitMs);
      await handle.close();
      return true;
    } catch (error) {
      if (isTaken(error)) {
        return false;
      }
      throw translated(error);
    }
  }

  private async renameWithoutReplacing(
    source: string,
    target: string,
    limitMs: number,
  ): Promise<boolean> {
    const moved = await this.bigStatsOrNull(source, limitMs);
    if (moved === null) {
      throw fileNotFound();
    }
    const occupant = await this.bigStatsOrNull(target, limitMs);
    if (occupant !== null && !isSameFile(moved, occupant)) {
      return false;
    }
    const reserved =
      occupant === null && !moved.isDirectory()
        ? await this.reserveFileName(target, limitMs)
        : null;
    if (reserved === false) {
      return false;
    }
    try {
      await this.call(() => rename(source, target), limitMs);
      return true;
    } catch (error) {
      if (reserved === true && !isFilesUnreachable(error)) {
        await rm(target, { force: true }).catch(() => undefined);
      }
      throw translated(error);
    }
  }

  async rename(from: RelativePath, to: RelativePath): Promise<boolean> {
    await this.reachable();
    const source = await this.contained(from);
    const target = await this.contained(to);
    return this.oneRenameAtATime(() =>
      this.renameWithoutReplacing(source, target, this.callLimitMs),
    );
  }

  private async finishingAnUpload<T>(
    name: string,
    work: (limitMs: number) => Promise<T>,
  ): Promise<T> {
    const started = Date.now();
    try {
      return await work(this.finishingLimitMs);
    } finally {
      const durationMs = Date.now() - started;
      if (durationMs > this.callLimitMs) {
        this.onSlowFinish(name, durationMs);
      }
    }
  }

  async placeUpload(
    part: RelativePath,
    target: RelativePath,
  ): Promise<StoredEntry | null> {
    return this.finishingAnUpload(nameOf(target), async (limitMs) => {
      await this.reachable(limitMs);
      const source = await this.contained(part, limitMs);
      const placed = await this.contained(target, limitMs);
      const renamed = await this.oneRenameAtATime(() =>
        this.renameWithoutReplacing(source, placed, limitMs),
      );
      if (!renamed) {
        return null;
      }
      const stats = await this.statsOrNull(placed, limitMs);
      if (stats === null) {
        throw fileNotFound();
      }
      return this.stored(target, stats);
    });
  }

  private async copyTree(source: string, target: string): Promise<void> {
    const dirents = await readdir(source, { withFileTypes: true });
    for (const dirent of dirents) {
      const from = this.path.join(source, dirent.name);
      const to = this.path.join(target, dirent.name);
      if (dirent.isDirectory()) {
        await mkdir(to);
        await this.copyTree(from, to);
      } else if (dirent.isFile()) {
        await copyFile(from, to, constants.COPYFILE_EXCL);
      }
    }
  }

  async copy(from: RelativePath, to: RelativePath): Promise<boolean> {
    await this.reachable();
    const source = await this.contained(from);
    const target = await this.contained(to);
    const stats = await this.statsOrNull(source);
    if (stats === null) {
      throw fileNotFound();
    }
    try {
      if (stats.isDirectory()) {
        await this.call(() => mkdir(target));
        await this.copyTree(source, target);
      } else {
        await copyFile(source, target, constants.COPYFILE_EXCL);
      }
      return true;
    } catch (error) {
      if (isTaken(error)) {
        return false;
      }
      if (isUnreachableCode(error)) {
        throw this.reachability.markUnreachable();
      }
      throw translated(error);
    }
  }

  async *read(
    path: RelativePath,
    slice: ContentSlice | null,
  ): AsyncIterable<Uint8Array> {
    await this.reachable();
    const absolute = await this.contained(path);
    yield* createReadStream(
      absolute,
      slice === null ? {} : { start: slice.start, end: slice.end },
    ) as AsyncIterable<Uint8Array>;
  }

  async readWhole(path: RelativePath, maxBytes: number): Promise<Uint8Array> {
    await this.reachable();
    const absolute = await this.contained(path);
    const stats = await this.statsOrNull(absolute);
    if (stats === null || stats.isDirectory()) {
      throw fileNotFound();
    }
    if (stats.size > maxBytes) {
      throw tooLarge(`The file is larger than ${String(maxBytes)} bytes`);
    }
    try {
      return new Uint8Array(await readFile(absolute));
    } catch (error) {
      throw translated(error);
    }
  }

  async write(path: RelativePath, content: Uint8Array): Promise<void> {
    await this.reachable();
    const absolute = await this.contained(path);
    try {
      await writeFile(absolute, content, { flag: "wx" });
    } catch (error) {
      throw translated(error);
    }
  }

  async receive(
    path: RelativePath,
    source: AsyncIterable<Uint8Array>,
    maxBytes: number,
  ): Promise<number> {
    await this.reachable();
    const absolute = await this.contained(path);
    let received = 0;
    const counted = async function* (): AsyncGenerator<Uint8Array> {
      for await (const chunk of source) {
        received += chunk.length;
        if (received > maxBytes) {
          throw tooLarge(UPLOAD_TOO_LARGE_MESSAGE);
        }
        yield chunk;
      }
    };
    const written = createWriteStream(absolute, { flags: "wx" });
    try {
      await pipeline(counted(), written);
      return received;
    } catch (error) {
      if (!isTaken(error)) {
        await closed(written);
        await rm(absolute, { force: true, maxRetries: 3 }).catch(
          () => undefined,
        );
      }
      throw isUnreachableCode(error)
        ? this.reachability.markUnreachable()
        : translated(error);
    }
  }

  async discard(path: RelativePath): Promise<void> {
    if (
      path.segments.length < TRASH_DEPTH_MIN ||
      !isTrashFolderName(path.segments[0] ?? "")
    ) {
      throw new Error("Only what is inside the trash folder can be discarded");
    }
    await this.reachable();
    const absolute = await this.contained(path);
    try {
      await rm(absolute, { recursive: true, force: true, maxRetries: 2 });
    } catch (error) {
      throw translated(error);
    }
  }
}
