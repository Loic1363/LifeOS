import { describe, expect, it } from "vitest";
import { parseByteRange, rangeLength } from "./byte-range.js";
import { CONFLICT_ATTEMPTS_MAX, numberedName } from "./conflict-name.js";
import { ENTRY_NAME_MAX_LENGTH, entryNameFault } from "./entry-name.js";
import {
  FILE_KINDS,
  UNKNOWN_MEDIA_TYPE,
  describeFile,
  extensionOf,
  isFileKind,
  isShownInline,
} from "./file-kind.js";
import { isHiddenName } from "./hidden-names.js";
import { foldName, nameMatches } from "./name-search.js";

const OFFICE_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument";
const WORD_MEDIA_TYPE = `${OFFICE_MEDIA_TYPE}.wordprocessingml.document`;
const SHEET_MEDIA_TYPE = `${OFFICE_MEDIA_TYPE}.spreadsheetml.sheet`;
const SLIDES_MEDIA_TYPE = `${OFFICE_MEDIA_TYPE}.presentationml.presentation`;

describe("isHiddenName", () => {
  it.each([
    ".git",
    ".DS_Store",
    ".lifeos-trash",
    "Thumbs.db",
    "thumbs.db",
    "desktop.ini",
    "Desktop.ini",
    "$RECYCLE.BIN",
    "System Volume Information",
  ])("hides %j", (name) => {
    expect(isHiddenName(name)).toBe(true);
  });

  it.each(["notes.txt", "thumbs.db.bak", "my desktop.ini", "a.git"])(
    "shows %j",
    (name) => {
      expect(isHiddenName(name)).toBe(false);
    },
  );
});

describe("describeFile", () => {
  it.each([
    ["beach.JPG", "image", "image/jpeg", true],
    ["scan.tiff", "image", "image/tiff", true],
    ["anim.gif", "image", "image/gif", true],
    ["photo.avif", "image", "image/avif", true],
    ["logo.svg", "image", "image/svg+xml", false],
    ["phone.heic", "image", "image/heic", false],
    ["bill.pdf", "pdf", "application/pdf", false],
    ["film.mp4", "video", "video/mp4", false],
    ["film.mkv", "video", "video/x-matroska", false],
    ["song.mp3", "audio", "audio/mpeg", false],
    ["notes.txt", "text", "text/plain", false],
    ["main.ts", "text", "text/plain", false],
    ["page.html", "text", "text/html", false],
    ["data.json", "text", "application/json", false],
    ["backup.zip", "archive", "application/zip", false],
    ["letter.docx", "document", WORD_MEDIA_TYPE, false],
    ["budget.xlsx", "spreadsheet", SHEET_MEDIA_TYPE, false],
    ["talk.pptx", "presentation", SLIDES_MEDIA_TYPE, false],
    ["program.exe", "other", UNKNOWN_MEDIA_TYPE, false],
    ["README", "other", UNKNOWN_MEDIA_TYPE, false],
    [".gitignore", "other", UNKNOWN_MEDIA_TYPE, false],
    ["constructor", "other", UNKNOWN_MEDIA_TYPE, false],
    ["x.constructor", "other", UNKNOWN_MEDIA_TYPE, false],
  ])("describes %s", (name, kind, mediaType, thumbnail) => {
    expect(describeFile(name)).toEqual({ kind, mediaType, thumbnail });
  });

  it("reads the extension after the last dot, in lower case", () => {
    expect(extensionOf("archive.tar.GZ")).toBe("gz");
    expect(extensionOf("README")).toBe("");
    expect(extensionOf(".profile")).toBe("");
  });

  it("only shows images, PDF, video and audio in the page", () => {
    expect(FILE_KINDS.filter(isShownInline)).toEqual([
      "image",
      "pdf",
      "video",
      "audio",
    ]);
    expect(isFileKind("folder")).toBe(true);
    expect(isFileKind("shortcut")).toBe(false);
  });
});

describe("numberedName", () => {
  it.each([
    ["report.pdf", 1, false, "report.pdf"],
    ["report.pdf", 2, false, "report (2).pdf"],
    ["report.pdf", 3, false, "report (3).pdf"],
    ["report (2).pdf", 2, false, "report (3).pdf"],
    ["report (9).pdf", 3, false, "report (11).pdf"],
    ["archive.tar.gz", 2, false, "archive.tar (2).gz"],
    ["README", 2, false, "README (2)"],
    [".profile", 2, false, ".profile (2)"],
    ["Photos", 2, true, "Photos (2)"],
    ["Photos.2026", 2, true, "Photos.2026 (2)"],
    ["Photos (2)", 2, true, "Photos (3)"],
  ])("gives %j at attempt %i", (name, attempt, folder, expected) => {
    expect(numberedName(name, attempt, folder)).toBe(expected);
  });

  it("shortens a name at the limit so the numbered one is still accepted", () => {
    const longest = `${"a".repeat(ENTRY_NAME_MAX_LENGTH - 4)}.pdf`;
    const numbered = numberedName(longest, CONFLICT_ATTEMPTS_MAX, false);

    expect(numbered.length).toBe(ENTRY_NAME_MAX_LENGTH);
    expect(numbered.endsWith(" (1000).pdf")).toBe(true);
    expect(entryNameFault(numbered)).toBeNull();
  });
});

describe("parseByteRange", () => {
  const SIZE = 1000;

  it.each([
    ["no header", undefined],
    ["an empty header", ""],
    ["another unit", "items=0-5"],
    ["several ranges", "bytes=0-5,10-15"],
    ["no number at all", "bytes=-"],
    ["an end before the start", "bytes=500-400"],
    ["letters", "bytes=a-b"],
  ])("answers the whole file for %s", (_, header) => {
    expect(parseByteRange(header, SIZE)).toEqual({ kind: "whole" });
  });

  it.each([
    ["bytes=0-499", 0, 499],
    ["bytes=500-999", 500, 999],
    ["bytes=500-", 500, 999],
    ["bytes=0-0", 0, 0],
    ["bytes=990-5000", 990, 999],
    ["bytes=-200", 800, 999],
    ["bytes=-5000", 0, 999],
    [" bytes=10-19 ", 10, 19],
  ])("reads %j", (header, start, end) => {
    const range = parseByteRange(header, SIZE);

    expect(range).toEqual({ kind: "partial", start, end });
    expect(rangeLength(range, SIZE)).toBe(end - start + 1);
  });

  it.each(["bytes=1000-", "bytes=5000-6000", "bytes=-0"])(
    "cannot satisfy %j",
    (header) => {
      expect(parseByteRange(header, SIZE)).toEqual({ kind: "unsatisfiable" });
    },
  );

  it("cannot satisfy any range of an empty file, and sends it whole otherwise", () => {
    expect(parseByteRange("bytes=0-", 0)).toEqual({ kind: "unsatisfiable" });
    expect(parseByteRange("bytes=-10", 0)).toEqual({ kind: "unsatisfiable" });
    expect(rangeLength(parseByteRange(undefined, 0), 0)).toBe(0);
  });
});

describe("the search by name", () => {
  it("ignores case and accents on both sides", () => {
    expect(nameMatches("Été à la MER.jpg", foldName("ete"))).toBe(true);
    expect(nameMatches("ete a la mer.jpg", foldName("À LA mer"))).toBe(true);
    expect(nameMatches("beach.jpg", foldName("each"))).toBe(true);
    expect(nameMatches("beach.jpg", foldName("dune"))).toBe(false);
  });
});
