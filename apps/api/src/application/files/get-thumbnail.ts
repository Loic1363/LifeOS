import { describeFile } from "../../domain/files/file-kind.js";
import { formatRelativePath } from "../../domain/files/relative-path.js";
import { requireFile } from "./browse-files.js";
import { requirePath } from "./file-entry.js";
import type { FileStore } from "./file-store.js";
import { fileNotFound } from "./files-error.js";
import type { FilesLimits } from "./files-limits.js";
import type {
  ThumbnailCache,
  ThumbnailSource,
  Thumbnailer,
} from "./thumbnails.js";

const PATH_FIELD = ["path"];

export class GetThumbnail {
  constructor(
    private readonly store: FileStore,
    private readonly thumbnailer: Thumbnailer,
    private readonly cache: ThumbnailCache,
    private readonly limits: FilesLimits,
  ) {}

  async execute(pathText: string): Promise<Uint8Array> {
    const path = requirePath(pathText, PATH_FIELD);
    const entry = await requireFile(this.store, path);
    const size = entry.size ?? 0;
    if (
      !describeFile(entry.name).thumbnail ||
      size > this.limits.thumbnailSourceMaxBytes
    ) {
      throw fileNotFound();
    }
    const source: ThumbnailSource = {
      path: formatRelativePath(path),
      size,
      modifiedAt: entry.modifiedAt,
    };
    const cached = await this.cache.find(source);
    if (cached !== null) {
      return cached;
    }
    const thumbnail = await this.thumbnailer.render(() =>
      this.store.readWhole(path, this.limits.thumbnailSourceMaxBytes),
    );
    if (thumbnail === null) {
      throw fileNotFound();
    }
    await this.cache.keep(source, thumbnail);
    return thumbnail;
  }
}
