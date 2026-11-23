import type { FileKind, FilesEntry } from "@lifeos/contracts";

export const FOLDER_TYPE = "Folder";
export const UNNAMED_TYPE = "File";
export const PDF_TYPE = "PDF document";
export const PLAIN_TEXT_TYPE = "Text document";

const PLAIN_TEXT_EXTENSION = "TXT";

const KIND_NOUNS: Readonly<
  Record<Exclude<FileKind, "folder" | "pdf">, string>
> = {
  image: "image",
  video: "video",
  audio: "audio",
  text: "file",
  archive: "archive",
  document: "document",
  spreadsheet: "spreadsheet",
  presentation: "presentation",
  other: "file",
};

export function extensionOf(name: string): string | null {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) {
    return null;
  }
  return name.slice(dot + 1).toUpperCase();
}

export function typeLabel(entry: Pick<FilesEntry, "kind" | "name">): string {
  if (entry.kind === "folder") {
    return FOLDER_TYPE;
  }
  if (entry.kind === "pdf") {
    return PDF_TYPE;
  }
  const extension = extensionOf(entry.name);
  if (extension === null) {
    return UNNAMED_TYPE;
  }
  if (entry.kind === "text" && extension === PLAIN_TEXT_EXTENSION) {
    return PLAIN_TEXT_TYPE;
  }
  return `${extension} ${KIND_NOUNS[entry.kind]}`;
}
