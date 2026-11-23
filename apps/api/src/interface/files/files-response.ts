import type {
  FilesEntriesResponse,
  FilesEntry,
  FilesListResponse,
  FilesLockStatus,
  FilesQuickAccessResponse,
  FilesSearchResponse,
  FilesSubfoldersResponse,
  FilesTrashItem,
  FilesTrashResponse,
} from "@lifeos/contracts";
import type {
  FolderListing,
  SearchOutcome,
  Subfolders,
} from "../../application/files/browse-files.js";
import type { FileEntry } from "../../application/files/file-entry.js";
import type { LockStatus } from "../../application/files/files-lock.js";
import type { PinnedFolder } from "../../application/files/manage-quick-access.js";
import type { TrashRecord } from "../../domain/files/trash-record.js";

export function toFilesEntry(entry: FileEntry): FilesEntry {
  return {
    name: entry.name,
    path: entry.path,
    kind: entry.kind,
    size: entry.size,
    modifiedAt: entry.modifiedAt.toISOString(),
    mediaType: entry.mediaType,
    thumbnail: entry.thumbnail,
  };
}

export function toFilesEntriesResponse(
  entries: readonly FileEntry[],
): FilesEntriesResponse {
  return { entries: entries.map(toFilesEntry) };
}

export function toFilesListResponse(listing: FolderListing): FilesListResponse {
  return {
    path: listing.path,
    entries: listing.entries.map(toFilesEntry),
    space:
      listing.space === null
        ? null
        : {
            freeBytes: Math.round(listing.space.freeBytes),
            totalBytes: Math.round(listing.space.totalBytes),
          },
  };
}

export function toFilesSearchResponse(
  outcome: SearchOutcome,
): FilesSearchResponse {
  return {
    path: outcome.path,
    query: outcome.query,
    results: outcome.results.map(toFilesEntry),
    cut: outcome.cut,
    elapsedMs: Math.round(outcome.elapsedMs),
  };
}

export function toFilesSubfoldersResponse(
  subfolders: Subfolders,
): FilesSubfoldersResponse {
  return {
    path: subfolders.path,
    folders: subfolders.folders.map((folder) => ({
      name: folder.name,
      path: folder.path,
    })),
  };
}

export function toFilesQuickAccessResponse(
  pins: readonly PinnedFolder[],
): FilesQuickAccessResponse {
  return {
    pins: pins.map((pin) => ({ id: pin.id, name: pin.name, path: pin.path })),
  };
}

export function toFilesTrashItem(record: TrashRecord): FilesTrashItem {
  return {
    id: record.id,
    name: record.name,
    originalPath: record.originalPath,
    kind: record.kind,
    size: record.size,
    deletedAt: record.deletedAt.toISOString(),
  };
}

export function toFilesTrashResponse(
  records: readonly TrashRecord[],
): FilesTrashResponse {
  return { items: records.map(toFilesTrashItem) };
}

export function toFilesLockStatus(status: LockStatus): FilesLockStatus {
  return {
    configured: status.configured,
    passwordSet: status.passwordSet,
    unlocked: status.unlocked,
    firstPasswordAllowed: status.firstPasswordAllowed,
    retryAfterSeconds: status.retryAfterSeconds,
  };
}
