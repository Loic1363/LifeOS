import { isInside, parentOf } from "./files-location";

export type ClipboardMode = "move" | "copy";

export interface FilesClipboard {
  readonly mode: ClipboardMode;
  readonly paths: readonly string[];
}

export function clipboardOf(
  mode: ClipboardMode,
  paths: readonly string[],
): FilesClipboard | null {
  return paths.length === 0 ? null : { mode, paths };
}

export function isCut(clipboard: FilesClipboard | null, path: string): boolean {
  return clipboard?.mode === "move" && clipboard.paths.includes(path);
}

function goesIntoItself(clipboard: FilesClipboard, folder: string): boolean {
  return clipboard.paths.some((path) => isInside(folder, path));
}

function isAlreadyThere(clipboard: FilesClipboard, folder: string): boolean {
  return (
    clipboard.mode === "move" &&
    clipboard.paths.every((path) => parentOf(path) === folder)
  );
}

export function canPasteInto(
  clipboard: FilesClipboard | null,
  folder: string,
): boolean {
  return (
    clipboard !== null &&
    !goesIntoItself(clipboard, folder) &&
    !isAlreadyThere(clipboard, folder)
  );
}

export function clipboardAfterPaste(
  clipboard: FilesClipboard,
): FilesClipboard | null {
  return clipboard.mode === "copy" ? clipboard : null;
}

export function clipboardText(clipboard: FilesClipboard | null): string | null {
  if (clipboard === null) {
    return null;
  }
  const count = clipboard.paths.length;
  return `${String(count)} ${count === 1 ? "item" : "items"} to ${clipboard.mode}`;
}
