import { createHash, randomBytes } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  utimes,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import type {
  ThumbnailCache,
  ThumbnailSource,
} from "../../application/files/thumbnails.js";

export const THUMBNAIL_EXTENSION = ".webp";
export const CACHE_KEPT_SHARE = 0.9;

const SHARD_LENGTH = 2;
const KEY_SEPARATOR = "\n";

interface CachedFile {
  readonly file: string;
  readonly size: number;
  readonly usedAt: number;
}

export function thumbnailKeyOf(source: ThumbnailSource): string {
  return createHash("sha256")
    .update(
      [
        source.path,
        String(source.size),
        String(source.modifiedAt.getTime()),
      ].join(KEY_SEPARATOR),
    )
    .digest("hex");
}

export class FolderThumbnailCache implements ThumbnailCache {
  private knownBytes: number | null = null;
  private trimming: Promise<void> = Promise.resolve();

  constructor(
    private readonly folder: string,
    private readonly maxBytes: number,
  ) {}

  private fileOf(source: ThumbnailSource): string {
    const key = thumbnailKeyOf(source);
    return join(
      this.folder,
      key.slice(0, SHARD_LENGTH),
      `${key}${THUMBNAIL_EXTENSION}`,
    );
  }

  async find(source: ThumbnailSource): Promise<Uint8Array | null> {
    const file = this.fileOf(source);
    try {
      const picture = await readFile(file);
      const now = new Date();
      await utimes(file, now, now).catch(() => undefined);
      return new Uint8Array(picture);
    } catch {
      return null;
    }
  }

  private async cachedFiles(): Promise<CachedFile[]> {
    const files: CachedFile[] = [];
    const shards = await readdir(this.folder, { withFileTypes: true }).catch(
      () => [],
    );
    for (const shard of shards.filter((entry) => entry.isDirectory())) {
      const names = await readdir(join(this.folder, shard.name)).catch(
        () => [],
      );
      for (const name of names.filter((item) =>
        item.endsWith(THUMBNAIL_EXTENSION),
      )) {
        const file = join(this.folder, shard.name, name);
        const stats = await stat(file).catch(() => null);
        if (stats !== null) {
          files.push({ file, size: stats.size, usedAt: stats.mtimeMs });
        }
      }
    }
    return files;
  }

  private async trim(): Promise<void> {
    const files = await this.cachedFiles();
    let total = files.reduce((sum, file) => sum + file.size, 0);
    if (total > this.maxBytes) {
      const kept = this.maxBytes * CACHE_KEPT_SHARE;
      for (const file of files.toSorted((a, b) => a.usedAt - b.usedAt)) {
        if (total <= kept) {
          break;
        }
        await rm(file.file, { force: true });
        total -= file.size;
      }
    }
    this.knownBytes = total;
  }

  private trimOnce(): Promise<void> {
    this.trimming = this.trimming
      .then(() => this.trim())
      .catch(() => undefined);
    return this.trimming;
  }

  async keep(source: ThumbnailSource, picture: Uint8Array): Promise<void> {
    const file = this.fileOf(source);
    const draft = `${file}.${randomBytes(4).toString("hex")}.tmp`;
    await mkdir(join(file, ".."), { recursive: true });
    await writeFile(draft, picture);
    await rename(draft, file);
    if (this.knownBytes === null) {
      await this.trimOnce();
      return;
    }
    this.knownBytes += picture.length;
    if (this.knownBytes > this.maxBytes) {
      await this.trimOnce();
    }
  }
}
