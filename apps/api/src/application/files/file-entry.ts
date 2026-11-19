import { type FileKind, describeFile } from "../../domain/files/file-kind.js";
import {
  type RelativePath,
  formatRelativePath,
  parseRelativePath,
} from "../../domain/files/relative-path.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { StoredEntry } from "./file-store.js";

export interface FileEntry {
  readonly name: string;
  readonly path: string;
  readonly kind: FileKind;
  readonly size: number | null;
  readonly modifiedAt: Date;
  readonly mediaType: string | null;
  readonly thumbnail: boolean;
}

export function toFileEntry(stored: StoredEntry): FileEntry {
  const shared = {
    name: stored.name,
    path: formatRelativePath(stored.path),
    size: stored.size,
    modifiedAt: stored.modifiedAt,
  };
  if (stored.folder) {
    return { ...shared, kind: "folder", mediaType: null, thumbnail: false };
  }
  const { kind, mediaType, thumbnail } = describeFile(stored.name);
  return { ...shared, kind, mediaType, thumbnail };
}

export function requirePath(
  text: string,
  field: readonly string[],
): RelativePath {
  const parsed = parseRelativePath(text, field);
  if (!parsed.ok) {
    throw new InvalidInputError(parsed.issues);
  }
  return parsed.value;
}
