import { existsSync, readFileSync, readdirSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  folderIn,
  removeFolder,
  temporaryFolder,
  writeIn,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { refusalOf } from "../../../test/refusal.js";
import { SequenceIds } from "../../../test/sequence-ids.js";
import { NodeFileStore } from "./node-file-store.js";
import { DEFAULT_FILES_LIMITS } from "../../application/files/files-limits.js";
import { ManageTrash } from "../../application/files/manage-trash.js";

const NOW = new Date("2026-11-19T19:05:12.000Z");
const LATER = new Date("2026-11-19T19:06:00.000Z");
const FIRST_ID = "20261119t190512-000000000001";
const HOUR_MS = 3_600_000;

let root: string;
let clock: FixedClock;
let reports: string[];
let trash: ManageTrash;

beforeEach(() => {
  root = temporaryFolder("trash");
  clock = new FixedClock(NOW);
  reports = [];
  trash = new ManageTrash(
    new NodeFileStore(root, clock),
    clock,
    new SequenceIds(),
    DEFAULT_FILES_LIMITS,
    (message) => reports.push(message),
  );
});

afterEach(() => {
  removeFolder(root);
});

function read(path: string): string {
  return readFileSync(join(root, ...path.split("/")), "utf8");
}

function listed(path = ""): string[] {
  const folder = join(root, ...path.split("/").filter(Boolean));
  return existsSync(folder) ? readdirSync(folder).toSorted() : [];
}

describe("deleting", () => {
  it("moves a file into the trash folder of the drive with a record of where it was", async () => {
    writeIn(root, "Photos/2026/beach.jpg", "12345");

    expect(await trash.trash(["Photos/2026/beach.jpg"])).toBe(1);

    expect(listed("Photos/2026")).toEqual([]);
    expect(listed(".lifeos-trash/items")).toEqual([FIRST_ID]);
    expect(read(`.lifeos-trash/items/${FIRST_ID}/content/beach.jpg`)).toBe(
      "12345",
    );
    expect(
      JSON.parse(read(`.lifeos-trash/items/${FIRST_ID}/record.json`)),
    ).toEqual({
      id: FIRST_ID,
      name: "beach.jpg",
      originalPath: "Photos/2026/beach.jpg",
      kind: "image",
      size: 5,
      deletedAt: "2026-11-19T19:05:12.000Z",
    });
  });

  it("moves a folder with everything under it", async () => {
    writeIn(root, "Photos/2026/beach.jpg", "12345");

    await trash.trash(["Photos"]);

    expect(listed()).toEqual([".lifeos-trash"]);
    expect(
      read(`.lifeos-trash/items/${FIRST_ID}/content/Photos/2026/beach.jpg`),
    ).toBe("12345");
    expect((await trash.list())[0]).toMatchObject({
      name: "Photos",
      originalPath: "Photos",
      kind: "folder",
      size: null,
    });
  });

  it("keeps two entries of the same name apart", async () => {
    writeIn(root, "notes.txt", "first");
    await trash.trash(["notes.txt"]);
    writeIn(root, "notes.txt", "second");
    await trash.trash(["notes.txt"]);

    expect(listed(".lifeos-trash/items")).toHaveLength(2);
    expect((await trash.list()).map((item) => item.originalPath)).toEqual([
      "notes.txt",
      "notes.txt",
    ]);
  });

  it("deletes nothing when one entry is missing, refused or the root", async () => {
    writeIn(root, "a.txt", "first");

    expect(await refusalOf(trash.trash(["a.txt", "missing.txt"]))).toBe(
      "not_found",
    );
    expect(await refusalOf(trash.trash(["a.txt", "../b.txt"]))).toMatch(
      /^invalid paths\.1: /,
    );
    expect(await refusalOf(trash.trash(["a.txt", ""]))).toBe(
      "invalid paths.1: must not be the root of the drive",
    );
    expect(await refusalOf(trash.trash([".lifeos-trash"]))).toMatch(
      /^invalid paths\.0: /,
    );

    expect(read("a.txt")).toBe("first");
    expect(await trash.list()).toEqual([]);
  });
});

describe("the trash view", () => {
  it("is empty before anything was deleted", async () => {
    expect(await trash.list()).toEqual([]);
  });

  it("lists the items with their original place and date, the newest first", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "Photos/beach.jpg", "12345");
    await trash.trash(["a.txt"]);
    clock.moveTo(LATER);
    await trash.trash(["Photos/beach.jpg"]);

    expect(await trash.list()).toEqual([
      {
        id: "20261119t190600-000000000002",
        name: "beach.jpg",
        originalPath: "Photos/beach.jpg",
        kind: "image",
        size: 5,
        deletedAt: LATER,
      },
      {
        id: FIRST_ID,
        name: "a.txt",
        originalPath: "a.txt",
        kind: "text",
        size: 5,
        deletedAt: NOW,
      },
    ]);
  });

  it("skips an item whose record cannot be read and reports it", async () => {
    writeIn(root, "a.txt", "first");
    await trash.trash(["a.txt"]);
    writeIn(root, ".lifeos-trash/items/broken/record.json", "not json");
    folderIn(root, ".lifeos-trash/items/no-record");
    writeIn(
      root,
      ".lifeos-trash/items/forged/record.json",
      JSON.stringify({
        id: "forged",
        name: "x.txt",
        originalPath: "../../outside.txt",
        kind: "text",
        size: 1,
        deletedAt: NOW.toISOString(),
      }),
    );

    expect((await trash.list()).map((item) => item.id)).toEqual([FIRST_ID]);
    expect(reports).toHaveLength(3);
    expect(reports.join(" ")).toContain("broken");
  });
});

describe("restoring", () => {
  it("puts an item back where it was and forgets it", async () => {
    writeIn(root, "Photos/2026/beach.jpg", "12345");
    await trash.trash(["Photos/2026/beach.jpg"]);

    const restored = await trash.restore([FIRST_ID]);

    expect(restored).toMatchObject([
      { name: "beach.jpg", path: "Photos/2026/beach.jpg", size: 5 },
    ]);
    expect(read("Photos/2026/beach.jpg")).toBe("12345");
    expect(listed(".lifeos-trash/items")).toEqual([]);
    expect(await trash.list()).toEqual([]);
  });

  it("creates again the folders that are gone", async () => {
    writeIn(root, "Photos/2026/beach.jpg", "12345");
    await trash.trash(["Photos/2026/beach.jpg"]);
    await trash.trash(["Photos"]);

    await trash.restore([FIRST_ID]);

    expect(read("Photos/2026/beach.jpg")).toBe("12345");
  });

  it("keeps both with a suffix when the place was taken meanwhile", async () => {
    writeIn(root, "notes.txt", "first");
    folderIn(root, "Photos");
    await trash.trash(["notes.txt", "Photos"]);
    writeIn(root, "notes.txt", "second");
    writeIn(root, "Photos/new.jpg", "new");

    const restored = await trash.restore([
      FIRST_ID,
      "20261119t190512-000000000002",
    ]);

    expect(restored.map((entry) => entry.path)).toEqual([
      "notes (2).txt",
      "Photos (2)",
    ]);
    expect(read("notes.txt")).toBe("second");
    expect(read("notes (2).txt")).toBe("first");
    expect(read("Photos/new.jpg")).toBe("new");
  });

  it("restores a whole folder", async () => {
    writeIn(root, "Photos/2026/beach.jpg", "12345");
    await trash.trash(["Photos"]);

    await trash.restore([FIRST_ID]);

    expect(read("Photos/2026/beach.jpg")).toBe("12345");
  });

  it("restores nothing when one identifier is unknown", async () => {
    writeIn(root, "a.txt", "first");
    await trash.trash(["a.txt"]);

    expect(await refusalOf(trash.restore([FIRST_ID, "unknown"]))).toBe(
      "not_found",
    );
    expect(await refusalOf(trash.restore(["../../a"]))).toBe("not_found");

    expect(existsSync(join(root, "a.txt"))).toBe(false);
    expect(await trash.list()).toHaveLength(1);
  });
});

describe("deleting for good", () => {
  it("removes one item and leaves the others", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "b.txt", "second");
    await trash.trash(["a.txt", "b.txt"]);

    await trash.deletePermanently(FIRST_ID);

    expect((await trash.list()).map((item) => item.name)).toEqual(["b.txt"]);
    expect(listed(".lifeos-trash/items")).toEqual([
      "20261119t190512-000000000002",
    ]);
  });

  it("answers not found for an unknown identifier and for anything that is not one", async () => {
    writeIn(root, "kept.txt", "kept");

    expect(await refusalOf(trash.deletePermanently("unknown"))).toBe(
      "not_found",
    );
    expect(await refusalOf(trash.deletePermanently(".."))).toBe("not_found");
    expect(await refusalOf(trash.deletePermanently("../../kept.txt"))).toBe(
      "not_found",
    );
    expect(read("kept.txt")).toBe("kept");
  });

  it("empties the trash, and leaves the rest of the drive alone", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "Photos/beach.jpg", "12345");
    writeIn(root, "kept.txt", "kept");
    await trash.trash(["a.txt", "Photos"]);
    folderIn(root, ".lifeos-trash/items/no-record");

    await trash.empty();

    expect(listed(".lifeos-trash/items")).toEqual([]);
    expect(await trash.list()).toEqual([]);
    expect(listed()).toEqual([".lifeos-trash", "kept.txt"]);
  });

  it("empties a trash that never held anything", async () => {
    await trash.empty();

    expect(await trash.list()).toEqual([]);
  });

  it("removes with the trash the parts of uploads a day old, not those in progress", async () => {
    const stale = writeIn(root, ".lifeos-trash/uploads/stale.part", "old");
    const recent = writeIn(root, ".lifeos-trash/uploads/recent.part", "new");
    const dayAgo = new Date(NOW.getTime() - 25 * HOUR_MS);
    utimesSync(stale, dayAgo, dayAgo);
    utimesSync(recent, NOW, NOW);

    await trash.empty();

    expect(listed(".lifeos-trash/uploads")).toEqual(["recent.part"]);
  });
});
