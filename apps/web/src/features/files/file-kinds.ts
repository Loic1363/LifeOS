import type { FileKind, FilesEntry } from "@lifeos/contracts";
import { ClapperboardPlayIcon } from "@solar-icons/react/linear/clapperboard-play";
import { DocumentIcon } from "@solar-icons/react/linear/document";
import { DocumentTextIcon } from "@solar-icons/react/linear/document-text";
import { FileIcon } from "@solar-icons/react/linear/file";
import { FileZipIcon } from "@solar-icons/react/linear/file-zip";
import { FileTextIcon } from "@solar-icons/react/linear/file-text";
import { FolderIcon } from "@solar-icons/react/linear/folder";
import { GalleryIcon } from "@solar-icons/react/linear/gallery";
import { MusicNoteIcon } from "@solar-icons/react/linear/music-note";
import { PresentationGraphIcon } from "@solar-icons/react/linear/presentation-graph";
import { TableIcon } from "@solar-icons/react/linear/table";
import { formatBytes, formatFileDate } from "../../style";
import type { IconGlyph } from "../../ui";

export const kindLabels: Readonly<Record<FileKind, string>> = {
  folder: "Folder",
  image: "Image",
  pdf: "PDF",
  video: "Video",
  audio: "Audio",
  text: "Text",
  archive: "Archive",
  document: "Document",
  spreadsheet: "Spreadsheet",
  presentation: "Presentation",
  other: "File",
};

export const kindGlyphs: Readonly<Record<FileKind, IconGlyph>> = {
  folder: FolderIcon,
  image: GalleryIcon,
  pdf: DocumentTextIcon,
  video: ClapperboardPlayIcon,
  audio: MusicNoteIcon,
  text: FileTextIcon,
  archive: FileZipIcon,
  document: DocumentIcon,
  spreadsheet: TableIcon,
  presentation: PresentationGraphIcon,
  other: FileIcon,
};

export const NO_SIZE = "—";

export function sizeText(entry: Pick<FilesEntry, "size">): string {
  return entry.size === null ? NO_SIZE : formatBytes(entry.size);
}

export function modifiedText(entry: Pick<FilesEntry, "modifiedAt">): string {
  return formatFileDate(new Date(entry.modifiedAt));
}

export function detailText(entry: FilesEntry): string {
  return entry.size === null
    ? modifiedText(entry)
    : `${sizeText(entry)} · ${modifiedText(entry)}`;
}

export function isFolder(entry: Pick<FilesEntry, "kind">): boolean {
  return entry.kind === "folder";
}
