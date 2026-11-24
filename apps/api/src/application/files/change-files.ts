import {
  TRASH_NAME_MESSAGE,
  entryNameFault,
  isTrashFolderName,
} from "../../domain/files/entry-name.js";
import {
  type RelativePath,
  childPath,
  isRootPath,
  isSameOrInside,
  isSamePath,
  nameOf,
  parentOf,
} from "../../domain/files/relative-path.js";
import { UPLOAD_PART_EXTENSION } from "../../domain/files/trash-record.js";
import type { Clock } from "../clock.js";
import { invalidInput } from "../invalid-input-error.js";
import { requireFolder } from "./browse-files.js";
import type { EntryMoveObserver } from "./entry-moves.js";
import { type FileEntry, requirePath, toFileEntry } from "./file-entry.js";
import type { FileStore, StoredEntry } from "./file-store.js";
import {
  fileNotFound,
  filesConflict,
  noSpace,
  tooLarge,
} from "./files-error.js";
import type { RandomIds } from "./files-lock-ports.js";
import type { FilesLimits } from "./files-limits.js";
import { placeWithoutReplacing } from "./place-entry.js";
import { removeStaleParts, uploadsFolder } from "./upload-parts.js";

export const ROOT_MESSAGE = "must not be the root of the drive";
export const INTO_ITSELF_MESSAGE = "is a folder that cannot go into itself";
export const UPLOAD_TOO_LARGE_MESSAGE =
  "The file is larger than the upload limit";

const PATH_FIELD = ["path"];
const NAME_FIELD = ["name"];
const DESTINATION_FIELD = ["destination"];

export interface Upload {
  readonly folder: string;
  readonly name: string;
  readonly declaredBytes: number | null;
  readonly source: AsyncIterable<Uint8Array>;
}

function requireName(name: string, folder: RelativePath): string {
  const fault =
    entryNameFault(name) ??
    (isRootPath(folder) && isTrashFolderName(name) ? TRASH_NAME_MESSAGE : null);
  if (fault !== null) {
    throw invalidInput(NAME_FIELD, fault);
  }
  return name;
}

function nameTaken(name: string): Error {
  return filesConflict(`A file or folder named “${name}” already exists here`);
}

export class ChangeFiles {
  constructor(
    private readonly store: FileStore,
    private readonly clock: Clock,
    private readonly ids: RandomIds,
    private readonly limits: FilesLimits,
    private readonly moves: EntryMoveObserver,
  ) {}

  private async existing(path: RelativePath): Promise<StoredEntry> {
    const entry = await this.store.entry(path);
    if (entry === null) {
      throw fileNotFound();
    }
    return entry;
  }

  private async entryAt(path: RelativePath): Promise<FileEntry> {
    return toFileEntry(await this.existing(path));
  }

  async createFolder(folderText: string, name: string): Promise<FileEntry> {
    const folder = requirePath(folderText, PATH_FIELD);
    const path = childPath(folder, requireName(name, folder));
    await requireFolder(this.store, folder);
    if (!(await this.store.createFolder(path))) {
      throw nameTaken(name);
    }
    return this.entryAt(path);
  }

  async rename(pathText: string, name: string): Promise<FileEntry> {
    const path = this.movable(pathText, PATH_FIELD);
    const target = childPath(parentOf(path), requireName(name, parentOf(path)));
    await this.existing(path);
    if (name !== nameOf(path)) {
      if (!(await this.store.rename(path, target))) {
        throw nameTaken(name);
      }
      await this.moves.entryMoved(path, target);
    }
    return this.entryAt(target);
  }

  private async moveInto(
    source: StoredEntry,
    destination: RelativePath,
  ): Promise<RelativePath> {
    const target = await placeWithoutReplacing(
      destination,
      source.name,
      source.folder,
      (candidate) => this.store.rename(source.path, candidate),
    );
    await this.moves.entryMoved(source.path, target);
    return target;
  }

  private movable(text: string, field: readonly string[]): RelativePath {
    const path = requirePath(text, field);
    if (isRootPath(path)) {
      throw invalidInput(field, ROOT_MESSAGE);
    }
    return path;
  }

  private async transferable(
    pathTexts: readonly string[],
    destinationText: string,
  ): Promise<{
    readonly sources: readonly StoredEntry[];
    readonly destination: RelativePath;
  }> {
    const destination = requirePath(destinationText, DESTINATION_FIELD);
    const paths = pathTexts.map((text, index) =>
      this.movable(text, ["paths", String(index)]),
    );
    await requireFolder(this.store, destination, DESTINATION_FIELD);
    const sources: StoredEntry[] = [];
    for (const [index, path] of paths.entries()) {
      const source = await this.existing(path);
      if (source.folder && isSameOrInside(path, destination)) {
        throw invalidInput(["paths", String(index)], INTO_ITSELF_MESSAGE);
      }
      sources.push(source);
    }
    return { sources, destination };
  }

  async move(
    pathTexts: readonly string[],
    destinationText: string,
  ): Promise<readonly FileEntry[]> {
    const { sources, destination } = await this.transferable(
      pathTexts,
      destinationText,
    );
    const moved: FileEntry[] = [];
    for (const source of sources) {
      const target = isSamePath(parentOf(source.path), destination)
        ? source.path
        : await this.moveInto(source, destination);
      moved.push(await this.entryAt(target));
    }
    return moved;
  }

  async copy(
    pathTexts: readonly string[],
    destinationText: string,
  ): Promise<readonly FileEntry[]> {
    const { sources, destination } = await this.transferable(
      pathTexts,
      destinationText,
    );
    const copied: FileEntry[] = [];
    for (const source of sources) {
      const target = await placeWithoutReplacing(
        destination,
        source.name,
        source.folder,
        (candidate) => this.store.copy(source.path, candidate),
      );
      copied.push(await this.entryAt(target));
    }
    return copied;
  }

  private async refuseWhatCannotFit(
    declaredBytes: number | null,
  ): Promise<void> {
    if (declaredBytes === null) {
      return;
    }
    if (declaredBytes > this.limits.uploadMaxBytes) {
      throw tooLarge(UPLOAD_TOO_LARGE_MESSAGE);
    }
    const space = await this.store.space();
    if (space !== null && declaredBytes > space.freeBytes) {
      throw noSpace();
    }
  }

  async upload(upload: Upload): Promise<FileEntry> {
    const folder = requirePath(upload.folder, PATH_FIELD);
    const name = requireName(upload.name, folder);
    await requireFolder(this.store, folder);
    await this.refuseWhatCannotFit(upload.declaredBytes);
    await this.store.ensureFolder(uploadsFolder());
    await removeStaleParts(
      this.store,
      this.clock.now(),
      this.limits.stalePartMs,
    );
    const part = childPath(
      uploadsFolder(),
      `${this.ids.next()}${UPLOAD_PART_EXTENSION}`,
    );
    try {
      await this.store.receive(part, upload.source, this.limits.uploadMaxBytes);
      const placed: StoredEntry[] = [];
      await placeWithoutReplacing(folder, name, false, async (target) => {
        const entry = await this.store.placeUpload(part, target);
        if (entry !== null) {
          placed.push(entry);
        }
        return entry !== null;
      });
      const [entry] = placed;
      if (entry === undefined) {
        throw fileNotFound();
      }
      return toFileEntry(entry);
    } catch (error) {
      await this.store.discard(part).catch(() => undefined);
      throw error;
    }
  }
}
