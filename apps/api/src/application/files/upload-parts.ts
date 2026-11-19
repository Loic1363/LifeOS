import { TRASH_FOLDER_NAME } from "../../domain/files/entry-name.js";
import {
  type RelativePath,
  trashPath,
} from "../../domain/files/relative-path.js";
import { TRASH_UPLOADS_FOLDER } from "../../domain/files/trash-record.js";
import type { FileStore } from "./file-store.js";

export function uploadsFolder(): RelativePath {
  return trashPath(TRASH_FOLDER_NAME, TRASH_UPLOADS_FOLDER);
}

export async function removeStaleParts(
  store: FileStore,
  now: Date,
  stalePartMs: number,
): Promise<void> {
  if ((await store.entry(uploadsFolder())) === null) {
    return;
  }
  const oldest = now.getTime() - stalePartMs;
  for (const part of await store.list(uploadsFolder())) {
    if (part.modifiedAt.getTime() < oldest) {
      await store.discard(part.path);
    }
  }
}
