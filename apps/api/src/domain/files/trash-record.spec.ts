import { describe, expect, it } from "vitest";
import {
  TRASH_ID_MAX_LENGTH,
  type TrashRecord,
  isTrashId,
  parseTrashRecord,
  serializeTrashRecord,
  trashIdOf,
} from "./trash-record.js";

const RECORD: TrashRecord = {
  id: "20261119t190512-3f9a2c1b7d4e",
  name: "beach.jpg",
  originalPath: "Photos/2026/beach.jpg",
  kind: "image",
  size: 2_400_000,
  deletedAt: new Date("2026-11-19T19:05:12.000Z"),
};

describe("trashIdOf", () => {
  it("is the instant in UTC followed by the random part", () => {
    expect(trashIdOf(RECORD.deletedAt, "3F9A2C1B7D4E")).toBe(RECORD.id);
    expect(isTrashId(RECORD.id)).toBe(true);
  });

  it.each(["", "../x", "a/b", "A", "a--b", "a b", "a".repeat(65)])(
    "is not %j",
    (text) => {
      expect(isTrashId(text)).toBe(false);
    },
  );

  it("accepts an identifier of the longest length", () => {
    expect(isTrashId("a".repeat(TRASH_ID_MAX_LENGTH))).toBe(true);
  });
});

describe("a trash record", () => {
  it("is read back as it was written", () => {
    expect(parseTrashRecord(serializeTrashRecord(RECORD))).toEqual(RECORD);
    expect(
      parseTrashRecord(
        serializeTrashRecord({ ...RECORD, kind: "folder", size: null }),
      ),
    ).toEqual({ ...RECORD, kind: "folder", size: null });
  });

  it.each([
    ["a text that is not JSON", "not json"],
    ["a list", "[]"],
    ["nothing", "null"],
    ["a missing field", JSON.stringify({ id: RECORD.id })],
    ["an identifier that is a path", { id: "../../x" }],
    ["a name that is a path", { name: "../beach.jpg" }],
    ["an original place outside the drive", { originalPath: "../beach.jpg" }],
    ["an absolute original place", { originalPath: "C:\\beach.jpg" }],
    ["an original place in the trash", { originalPath: ".lifeos-trash/x" }],
    ["the root as original place", { originalPath: "" }],
    ["an unknown kind", { kind: "shortcut" }],
    ["a negative size", { size: -1 }],
    ["a size that is a text", { size: "12" }],
    ["a date that is not one", { deletedAt: "yesterday" }],
  ])("is refused with %s", (_, change) => {
    const text =
      typeof change === "string"
        ? change
        : JSON.stringify({
            ...RECORD,
            deletedAt: RECORD.deletedAt.toISOString(),
            ...change,
          });

    expect(parseTrashRecord(text)).toBeNull();
  });
});
