import { describe, expect, it } from "vitest";
import {
  CONTROL_CHARACTER_MESSAGE,
  DOT_NAME_MESSAGE,
  EMPTY_NAME_MESSAGE,
  ENTRY_NAME_MAX_LENGTH,
  FORBIDDEN_CHARACTER_MESSAGE,
  LONG_NAME_MESSAGE,
  RESERVED_NAME_MESSAGE,
  TRAILING_CHARACTER_MESSAGE,
  TRASH_FOLDER_NAME,
  entryNameFault,
  isReservedDeviceName,
  isTrashFolderName,
} from "./entry-name.js";

describe("entryNameFault", () => {
  it.each([
    "notes.txt",
    "Été 2026",
    ".hidden",
    "a.b.c",
    " leading space",
    "semi;colon, comma & co (2)",
    "a".repeat(ENTRY_NAME_MAX_LENGTH),
  ])("accepts %j", (name) => {
    expect(entryNameFault(name)).toBeNull();
  });

  it.each([
    ["", EMPTY_NAME_MESSAGE],
    [".", DOT_NAME_MESSAGE],
    ["..", DOT_NAME_MESSAGE],
    ["a".repeat(ENTRY_NAME_MAX_LENGTH + 1), LONG_NAME_MESSAGE],
    ["a\u0000b", CONTROL_CHARACTER_MESSAGE],
    ["a\u001fb", CONTROL_CHARACTER_MESSAGE],
    ["a\u007fb", CONTROL_CHARACTER_MESSAGE],
    ["a/b", FORBIDDEN_CHARACTER_MESSAGE],
    ["a\\b", FORBIDDEN_CHARACTER_MESSAGE],
    ["a:b", FORBIDDEN_CHARACTER_MESSAGE],
    ["a<b", FORBIDDEN_CHARACTER_MESSAGE],
    ["a>b", FORBIDDEN_CHARACTER_MESSAGE],
    ['a"b', FORBIDDEN_CHARACTER_MESSAGE],
    ["a|b", FORBIDDEN_CHARACTER_MESSAGE],
    ["a?b", FORBIDDEN_CHARACTER_MESSAGE],
    ["a*b", FORBIDDEN_CHARACTER_MESSAGE],
    ["notes.", TRAILING_CHARACTER_MESSAGE],
    ["notes ", TRAILING_CHARACTER_MESSAGE],
    ["...", TRAILING_CHARACTER_MESSAGE],
    ["NUL", RESERVED_NAME_MESSAGE],
    ["nul.txt", RESERVED_NAME_MESSAGE],
    ["Com3.backup.zip", RESERVED_NAME_MESSAGE],
  ])("refuses %j", (name, message) => {
    expect(entryNameFault(name)).toBe(message);
  });
});

describe("isReservedDeviceName", () => {
  it.each([
    "CON",
    "PRN",
    "AUX",
    "NUL",
    "COM0",
    "COM9",
    "LPT0",
    "LPT9",
    "COM¹",
    "LPT³",
    "CONIN$",
    "CONOUT$",
    "aux.h",
    "con  .txt",
  ])("knows %j", (name) => {
    expect(isReservedDeviceName(name)).toBe(true);
  });

  it.each(["CONSOLE", "COM10", "LPT", "NULL", "a.con", "auxiliary.txt"])(
    "leaves %j alone",
    (name) => {
      expect(isReservedDeviceName(name)).toBe(false);
    },
  );
});

describe("isTrashFolderName", () => {
  it("knows the trash folder whatever its case", () => {
    expect(isTrashFolderName(TRASH_FOLDER_NAME)).toBe(true);
    expect(isTrashFolderName(".LIFEOS-TRASH")).toBe(true);
    expect(isTrashFolderName(".lifeos-trash2")).toBe(false);
    expect(isTrashFolderName("lifeos-trash")).toBe(false);
  });
});
