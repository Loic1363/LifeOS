export interface DroppedFiles {
  readonly files: readonly File[];
  readonly skippedFolders: number;
}

interface DroppedEntry {
  readonly isDirectory: boolean;
}

interface DroppedItem {
  readonly kind: string;
  getAsFile(): File | null;
  webkitGetAsEntry?: () => DroppedEntry | null;
}

export interface DropPayload {
  readonly files: ArrayLike<File>;
  readonly items?: ArrayLike<DroppedItem>;
}

export const FOLDERS_SKIPPED =
  "Folders can't be dropped: open the folder and drop its files.";

function isFolderItem(item: DroppedItem): boolean {
  return item.webkitGetAsEntry?.()?.isDirectory === true;
}

export function droppedFilesOf(payload: DropPayload): DroppedFiles {
  const items = payload.items === undefined ? [] : Array.from(payload.items);
  const fileItems = items.filter((item) => item.kind === "file");
  if (fileItems.length === 0) {
    return { files: Array.from(payload.files), skippedFolders: 0 };
  }
  const folders = fileItems.filter(isFolderItem);
  const files = fileItems
    .filter((item) => !isFolderItem(item))
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null);
  return { files, skippedFolders: folders.length };
}
