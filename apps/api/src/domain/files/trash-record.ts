import { entryNameFault } from "./entry-name.js";
import { type FileKind, isFileKind } from "./file-kind.js";
import { parseRelativePath } from "./relative-path.js";

export const TRASH_ID_MAX_LENGTH = 64;
export const TRASH_ID_PATTERN = /^[0-9a-z]+(-[0-9a-z]+)*$/;
export const TRASH_ITEMS_FOLDER = "items";
export const TRASH_UPLOADS_FOLDER = "uploads";
export const TRASH_CONTENT_FOLDER = "content";
export const TRASH_RECORD_FILE = "record.json";
export const UPLOAD_PART_EXTENSION = ".part";

export interface TrashRecord {
  readonly id: string;
  readonly name: string;
  readonly originalPath: string;
  readonly kind: FileKind;
  readonly size: number | null;
  readonly deletedAt: Date;
}

const ISO_PUNCTUATION = /[-:]/g;
const ISO_SECONDS_LENGTH = 15;

export function isTrashId(text: string): boolean {
  return text.length <= TRASH_ID_MAX_LENGTH && TRASH_ID_PATTERN.test(text);
}

export function trashIdOf(instant: Date, suffix: string): string {
  const stamp = instant
    .toISOString()
    .replace(ISO_PUNCTUATION, "")
    .slice(0, ISO_SECONDS_LENGTH)
    .toLowerCase();
  return `${stamp}-${suffix.toLowerCase()}`;
}

export function serializeTrashRecord(record: TrashRecord): string {
  return JSON.stringify({
    ...record,
    deletedAt: record.deletedAt.toISOString(),
  });
}

function isByteCount(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
  );
}

function fieldsOf(text: string): Readonly<Record<string, unknown>> | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Readonly<Record<string, unknown>>)
      : null;
  } catch {
    return null;
  }
}

export function parseTrashRecord(text: string): TrashRecord | null {
  const fields = fieldsOf(text);
  if (fields === null) {
    return null;
  }
  const { id, name, originalPath, kind, size, deletedAt } = fields;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof originalPath !== "string" ||
    typeof deletedAt !== "string" ||
    !isTrashId(id) ||
    entryNameFault(name) !== null ||
    originalPath === "" ||
    !parseRelativePath(originalPath).ok ||
    !isFileKind(kind) ||
    !isByteCount(size)
  ) {
    return null;
  }
  const deleted = new Date(deletedAt);
  return Number.isNaN(deleted.getTime())
    ? null
    : { id, name, originalPath, kind, size, deletedAt: deleted };
}
