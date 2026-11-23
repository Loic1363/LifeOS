import type { FileKind } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { extensionOf, typeLabel } from "./type-labels";

describe("the type of an entry", () => {
  it.each<[string, FileKind, string]>([
    ["Photos", "folder", "Folder"],
    ["holiday.jpg", "image", "JPG image"],
    ["scan.PNG", "image", "PNG image"],
    ["report.pdf", "pdf", "PDF document"],
    ["notes.txt", "text", "Text document"],
    ["readme.md", "text", "MD file"],
    ["clip.mp4", "video", "MP4 video"],
    ["song.mp3", "audio", "MP3 audio"],
    ["backup.zip", "archive", "ZIP archive"],
    ["letter.docx", "document", "DOCX document"],
    ["budget.xlsx", "spreadsheet", "XLSX spreadsheet"],
    ["talk.pptx", "presentation", "PPTX presentation"],
    ["setup.exe", "other", "EXE file"],
    ["Makefile", "other", "File"],
    [".gitignore", "other", "File"],
    ["archive.", "other", "File"],
    ["report.final.pdf", "pdf", "PDF document"],
  ])("calls %j, of kind %j, a %j", (name, kind, label) => {
    expect(typeLabel({ name, kind })).toBe(label);
  });

  it("reads the extension after the last dot, in capitals", () => {
    expect(extensionOf("photo.2026.jpeg")).toBe("JPEG");
    expect(extensionOf(".env")).toBeNull();
    expect(extensionOf("no-extension")).toBeNull();
  });
});
