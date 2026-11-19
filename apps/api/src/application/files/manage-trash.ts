import { TRASH_FOLDER_NAME } from "../../domain/files/entry-name.js";
import { describeFile } from "../../domain/files/file-kind.js";
import {
  type RelativePath,
  childPath,
  formatRelativePath,
  isRootPath,
  parentOf,
  parseRelativePath,
  trashPath,
} from "../../domain/files/relative-path.js";
import {
  TRASH_CONTENT_FOLDER,
  TRASH_ITEMS_FOLDER,
  TRASH_RECORD_FILE,
  type TrashRecord,
  isTrashId,
  parseTrashRecord,
  serializeTrashRecord,
  trashIdOf,
} from "../../domain/files/trash-record.js";
import type { Clock } from "../clock.js";
import { invalidInput } from "../invalid-input-error.js";
import { ROOT_MESSAGE } from "./change-files.js";
import { type FileEntry, requirePath, toFileEntry } from "./file-entry.js";
import type { FileStore, StoredEntry } from "./file-store.js";
import { fileNotFound } from "./files-error.js";
import type { RandomIds } from "./files-lock-ports.js";
import type { FilesLimits } from "./files-limits.js";
import { placeWithoutReplacing } from "./place-entry.js";
import { removeStaleParts } from "./upload-parts.js";

export const TRASH_RECORD_MAX_BYTES = 65_536;

export type TrashReport = (message: string) => void;

function itemsFolder(): RelativePath {
  return trashPath(TRASH_FOLDER_NAME, TRASH_ITEMS_FOLDER);
}

function itemFolder(id: string): RelativePath {
  return childPath(itemsFolder(), id);
}

function recordPath(id: string): RelativePath {
  return childPath(itemFolder(id), TRASH_RECORD_FILE);
}

function contentPath(id: string, name: string): RelativePath {
  return childPath(childPath(itemFolder(id), TRASH_CONTENT_FOLDER), name);
}

function newestFirst(first: TrashRecord, second: TrashRecord): number {
  return (
    second.deletedAt.getTime() - first.deletedAt.getTime() ||
    first.name.localeCompare(second.name) ||
    first.id.localeCompare(second.id)
  );
}

export class ManageTrash {
  constructor(
    private readonly store: FileStore,
    private readonly clock: Clock,
    private readonly ids: RandomIds,
    private readonly limits: FilesLimits,
    private readonly report: TrashReport,
  ) {}

  private recordOf(id: string, source: StoredEntry): TrashRecord {
    return {
      id,
      name: source.name,
      originalPath: formatRelativePath(source.path),
      kind: source.folder ? "folder" : describeFile(source.name).kind,
      size: source.size,
      deletedAt: this.clock.now(),
    };
  }

  private async moveToTrash(source: StoredEntry): Promise<void> {
    const id = trashIdOf(this.clock.now(), this.ids.next());
    await this.store.ensureFolder(
      childPath(itemFolder(id), TRASH_CONTENT_FOLDER),
    );
    await this.store.write(
      recordPath(id),
      new TextEncoder().encode(serializeTrashRecord(this.recordOf(id, source))),
    );
    const moved = await this.store
      .rename(source.path, contentPath(id, source.name))
      .catch(async (error: unknown) => {
        await this.store.discard(itemFolder(id));
        throw error;
      });
    if (!moved) {
      await this.store.discard(itemFolder(id));
      throw fileNotFound();
    }
  }

  async trash(pathTexts: readonly string[]): Promise<number> {
    const sources: StoredEntry[] = [];
    for (const [index, text] of pathTexts.entries()) {
      const field = ["paths", String(index)];
      const path = requirePath(text, field);
      if (isRootPath(path)) {
        throw invalidInput(field, ROOT_MESSAGE);
      }
      const source = await this.store.entry(path);
      if (source === null) {
        throw fileNotFound();
      }
      sources.push(source);
    }
    for (const source of sources) {
      await this.moveToTrash(source);
    }
    return sources.length;
  }

  private async readRecord(id: string): Promise<TrashRecord | null> {
    if (!isTrashId(id) || (await this.store.entry(recordPath(id))) === null) {
      return null;
    }
    const bytes = await this.store.readWhole(
      recordPath(id),
      TRASH_RECORD_MAX_BYTES,
    );
    const record = parseTrashRecord(new TextDecoder("utf-8").decode(bytes));
    return record?.id === id ? record : null;
  }

  async list(): Promise<readonly TrashRecord[]> {
    if ((await this.store.entry(itemsFolder())) === null) {
      return [];
    }
    const records: TrashRecord[] = [];
    for (const item of await this.store.names(itemsFolder())) {
      const record =
        item.kind === "folder" ? await this.readRecord(item.name) : null;
      if (record === null) {
        this.report(
          `The trash entry ${item.name} has no readable record and is not listed`,
        );
      } else {
        records.push(record);
      }
    }
    return records.toSorted(newestFirst);
  }

  private async restoreOne(record: TrashRecord): Promise<FileEntry> {
    const original = parseRelativePath(record.originalPath);
    const content = await this.store.entry(contentPath(record.id, record.name));
    if (!original.ok || content === null) {
      throw fileNotFound();
    }
    const folder = parentOf(original.value);
    await this.store.ensureFolder(folder);
    const placed = await placeWithoutReplacing(
      folder,
      record.name,
      content.folder,
      (target) => this.store.rename(content.path, target),
    );
    await this.store.discard(itemFolder(record.id));
    const restored = await this.store.entry(placed);
    if (restored === null) {
      throw fileNotFound();
    }
    return toFileEntry(restored);
  }

  async restore(ids: readonly string[]): Promise<readonly FileEntry[]> {
    const records: TrashRecord[] = [];
    for (const id of ids) {
      const record = await this.readRecord(id);
      if (record === null) {
        throw fileNotFound();
      }
      records.push(record);
    }
    const restored: FileEntry[] = [];
    for (const record of records) {
      restored.push(await this.restoreOne(record));
    }
    return restored;
  }

  async deletePermanently(id: string): Promise<void> {
    if (!isTrashId(id) || (await this.store.entry(itemFolder(id))) === null) {
      throw fileNotFound();
    }
    await this.store.discard(itemFolder(id));
  }

  async empty(): Promise<void> {
    if ((await this.store.entry(itemsFolder())) !== null) {
      for (const item of await this.store.names(itemsFolder())) {
        await this.store.discard(childPath(itemsFolder(), item.name));
      }
    }
    await removeStaleParts(
      this.store,
      this.clock.now(),
      this.limits.stalePartMs,
    );
  }
}
