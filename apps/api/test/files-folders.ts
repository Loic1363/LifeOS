import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type RelativePath,
  parseRelativePath,
} from "../src/domain/files/relative-path.js";

export function temporaryFolder(purpose: string): string {
  return mkdtempSync(join(tmpdir(), `lifeos-files-${purpose}-`));
}

function temporaryFolderIgnoresCase(): boolean {
  const folder = mkdtempSync(join(tmpdir(), "lifeos-files-case-"));
  try {
    writeFileSync(join(folder, "Case"), "");
    return existsSync(join(folder, "CASE"));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

export const DRIVE_IGNORES_CASE = temporaryFolderIgnoresCase();

export function removeFolder(folder: string): void {
  rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
}

export function writeIn(
  root: string,
  path: string,
  content: string | Uint8Array = "",
): string {
  const file = join(root, ...path.split("/"));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  return file;
}

export function folderIn(root: string, path: string): string {
  const folder = join(root, ...path.split("/"));
  mkdirSync(folder, { recursive: true });
  return folder;
}

export function linkFolder(target: string, link: string): void {
  symlinkSync(target, link, process.platform === "win32" ? "junction" : "dir");
}

export function relative(text: string): RelativePath {
  const parsed = parseRelativePath(text);
  if (!parsed.ok) {
    throw new Error(`${text} is not a path of the drive`);
  }
  return parsed.value;
}
