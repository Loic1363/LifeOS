import { isTrashFolderName } from "../../domain/files/entry-name.js";
import { isHiddenName } from "../../domain/files/hidden-names.js";
import { foldName, nameMatches } from "../../domain/files/name-search.js";
import {
  type RelativePath,
  childPath,
  formatRelativePath,
  isRootPath,
} from "../../domain/files/relative-path.js";
import type { Clock } from "../clock.js";
import { invalidInput } from "../invalid-input-error.js";
import { type FileEntry, requirePath, toFileEntry } from "./file-entry.js";
import type {
  ContentSlice,
  DriveSpace,
  FileStore,
  StoredEntry,
} from "./file-store.js";
import { fileNotFound, isFilesError, tooLarge } from "./files-error.js";
import type { FilesLimits } from "./files-limits.js";

export const NOT_A_FOLDER_MESSAGE = "is not a folder";
export const NOT_A_FILE_MESSAGE = "is a folder, not a file";
export const BINARY_TEXT_MESSAGE = "is not a text file";
export const TEXT_TOO_LARGE_MESSAGE = "The file is too large to be previewed";

const PATH_FIELD = ["path"];

export type SearchCut = "time" | "count";

export interface FolderListing {
  readonly path: string;
  readonly entries: readonly FileEntry[];
  readonly space: DriveSpace | null;
}

export interface Subfolder {
  readonly name: string;
  readonly path: string;
}

export interface Subfolders {
  readonly path: string;
  readonly folders: readonly Subfolder[];
}

export interface SearchOutcome {
  readonly path: string;
  readonly query: string;
  readonly results: readonly FileEntry[];
  readonly cut: SearchCut | null;
  readonly elapsedMs: number;
}

export interface TextPreview {
  readonly path: string;
  readonly text: string;
}

export function isListed(
  name: string,
  folder: RelativePath,
  hidden: boolean,
): boolean {
  if (isRootPath(folder) && isTrashFolderName(name)) {
    return false;
  }
  return hidden || !isHiddenName(name);
}

function byName(
  first: Pick<StoredEntry, "name">,
  second: Pick<StoredEntry, "name">,
): number {
  return first.name.localeCompare(second.name, "en", {
    numeric: true,
    sensitivity: "base",
  });
}

export async function requireFolder(
  store: FileStore,
  path: RelativePath,
  field: readonly string[] = PATH_FIELD,
): Promise<StoredEntry> {
  const entry = await store.entry(path);
  if (entry === null) {
    throw fileNotFound();
  }
  if (!entry.folder) {
    throw invalidInput(field, NOT_A_FOLDER_MESSAGE);
  }
  return entry;
}

export async function requireFile(
  store: FileStore,
  path: RelativePath,
): Promise<StoredEntry> {
  const entry = isRootPath(path) ? null : await store.entry(path);
  if (isRootPath(path) || entry?.folder === true) {
    throw invalidInput(PATH_FIELD, NOT_A_FILE_MESSAGE);
  }
  if (entry === null) {
    throw fileNotFound();
  }
  return entry;
}

export class BrowseFiles {
  constructor(
    private readonly store: FileStore,
    private readonly clock: Clock,
    private readonly limits: FilesLimits,
  ) {}

  async list(pathText: string, hidden: boolean): Promise<FolderListing> {
    const folder = requirePath(pathText, PATH_FIELD);
    await requireFolder(this.store, folder);
    const [entries, space] = await Promise.all([
      this.store.list(folder),
      this.store.space(),
    ]);
    return {
      path: formatRelativePath(folder),
      entries: entries
        .filter((entry) => isListed(entry.name, folder, hidden))
        .toSorted(byName)
        .map(toFileEntry),
      space,
    };
  }

  async subfolders(pathText: string, hidden: boolean): Promise<Subfolders> {
    const folder = requirePath(pathText, PATH_FIELD);
    await requireFolder(this.store, folder);
    const names = await this.store.names(folder);
    return {
      path: formatRelativePath(folder),
      folders: names
        .filter(
          (item) =>
            item.kind === "folder" && isListed(item.name, folder, hidden),
        )
        .toSorted(byName)
        .map((item) => ({
          name: item.name,
          path: formatRelativePath(childPath(folder, item.name)),
        })),
    };
  }

  async search(
    pathText: string,
    query: string,
    hidden: boolean,
  ): Promise<SearchOutcome> {
    const folder = requirePath(pathText, PATH_FIELD);
    await requireFolder(this.store, folder);
    const started = this.clock.now().getTime();
    const found = await this.searchUnder(
      folder,
      foldName(query),
      hidden,
      started,
    );
    return {
      path: formatRelativePath(folder),
      query,
      results: found.results,
      cut: found.cut,
      elapsedMs: Math.max(0, this.clock.now().getTime() - started),
    };
  }

  private async searchUnder(
    start: RelativePath,
    foldedQuery: string,
    hidden: boolean,
    started: number,
  ): Promise<Pick<SearchOutcome, "results" | "cut">> {
    const results: FileEntry[] = [];
    const waiting: RelativePath[] = [start];
    for (let folder = waiting.shift(); folder; folder = waiting.shift()) {
      for (const item of await this.namesIn(folder)) {
        if (
          this.clock.now().getTime() - started >=
          this.limits.searchTimeLimitMs
        ) {
          return { results, cut: "time" };
        }
        if (item.kind === "link" || !isListed(item.name, folder, hidden)) {
          continue;
        }
        const path = childPath(folder, item.name);
        if (item.kind === "folder") {
          waiting.push(path);
        }
        if (nameMatches(item.name, foldedQuery)) {
          const entry = await this.store.entry(path);
          if (entry !== null) {
            results.push(toFileEntry(entry));
          }
          if (results.length >= this.limits.searchMaxResults) {
            return { results, cut: "count" };
          }
        }
      }
    }
    return { results, cut: null };
  }

  private async namesIn(folder: RelativePath) {
    try {
      return await this.store.names(folder);
    } catch (error) {
      if (
        isFilesError(error) &&
        ["not_found", "conflict"].includes(error.refusal)
      ) {
        return [];
      }
      throw error;
    }
  }

  async file(pathText: string): Promise<FileEntry> {
    const path = requirePath(pathText, PATH_FIELD);
    return toFileEntry(await requireFile(this.store, path));
  }

  content(
    pathText: string,
    slice: ContentSlice | null,
  ): AsyncIterable<Uint8Array> {
    return this.store.read(requirePath(pathText, PATH_FIELD), slice);
  }

  async text(pathText: string): Promise<TextPreview> {
    const path = requirePath(pathText, PATH_FIELD);
    const entry = await requireFile(this.store, path);
    if ((entry.size ?? 0) > this.limits.textPreviewMaxBytes) {
      throw tooLarge(TEXT_TOO_LARGE_MESSAGE);
    }
    const bytes = await this.store.readWhole(
      path,
      this.limits.textPreviewMaxBytes,
    );
    if (bytes.includes(0)) {
      throw invalidInput(PATH_FIELD, BINARY_TEXT_MESSAGE);
    }
    return {
      path: formatRelativePath(path),
      text: new TextDecoder("utf-8").decode(bytes),
    };
  }
}
