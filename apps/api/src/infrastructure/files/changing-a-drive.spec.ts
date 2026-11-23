import { existsSync, readFileSync, readdirSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DRIVE_IGNORES_CASE,
  folderIn,
  linkFolder,
  removeFolder,
  temporaryFolder,
  writeIn,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { refusalOf } from "../../../test/refusal.js";
import { SequenceIds } from "../../../test/sequence-ids.js";
import { NodeFileStore } from "./node-file-store.js";
import { ChangeFiles } from "../../application/files/change-files.js";
import type { EntryMoveObserver } from "../../application/files/entry-moves.js";
import { formatRelativePath } from "../../domain/files/relative-path.js";
import type {
  DriveSpace,
  FileStore,
} from "../../application/files/file-store.js";
import {
  DEFAULT_FILES_LIMITS,
  type FilesLimits,
} from "../../application/files/files-limits.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");
const HOUR_MS = 3_600_000;

let root: string;
let outside: string;
let clock: FixedClock;

beforeEach(() => {
  root = temporaryFolder("change");
  outside = temporaryFolder("change-outside");
  clock = new FixedClock(NOW);
});

afterEach(() => {
  removeFolder(root);
  removeFolder(outside);
});

class FullDrive extends NodeFileStore {
  override space(): Promise<DriveSpace | null> {
    return Promise.resolve({ freeBytes: 10, totalBytes: 1000 });
  }
}

let moves: string[];

const recordingMoves: EntryMoveObserver = {
  entryMoved: (from, to) => {
    moves.push(`${formatRelativePath(from)} -> ${formatRelativePath(to)}`);
    return Promise.resolve();
  },
};

beforeEach(() => {
  moves = [];
});

function changing(
  limits: Partial<FilesLimits> = {},
  store: FileStore = new NodeFileStore(root, clock),
): ChangeFiles {
  return new ChangeFiles(
    store,
    clock,
    new SequenceIds(),
    { ...DEFAULT_FILES_LIMITS, ...limits },
    recordingMoves,
  );
}

async function* chunksOf(...texts: string[]): AsyncGenerator<Uint8Array> {
  for (const text of texts) {
    yield await Promise.resolve(Buffer.from(text));
  }
}

function read(path: string): string {
  return readFileSync(join(root, ...path.split("/")), "utf8");
}

function listed(path = ""): string[] {
  return readdirSync(join(root, ...path.split("/").filter(Boolean))).toSorted();
}

function partFiles(): string[] {
  const uploads = join(root, ".lifeos-trash", "uploads");
  return existsSync(uploads) ? readdirSync(uploads) : [];
}

const REFUSED_NAMES: readonly string[] = [
  "",
  ".",
  "..",
  "a/b",
  "a\\b",
  "C:",
  "notes.txt:stream",
  "NUL",
  "com1.txt",
  "notes.",
  "notes ",
  "a*b",
  "a".repeat(256),
];

describe("creating a folder", () => {
  it("creates it and answers its entry", async () => {
    folderIn(root, "Photos");

    expect(await changing().createFolder("Photos", "2026")).toMatchObject({
      name: "2026",
      path: "Photos/2026",
      kind: "folder",
    });
    expect(await changing().createFolder("", "Documents")).toMatchObject({
      path: "Documents",
    });
    expect(listed()).toEqual(["Documents", "Photos"]);
  });

  it("refuses a name that is taken, by a folder or by a file", async () => {
    folderIn(root, "Photos");
    writeIn(root, "notes");

    expect(await refusalOf(changing().createFolder("", "Photos"))).toBe(
      "conflict",
    );
    expect(await refusalOf(changing().createFolder("", "notes"))).toBe(
      "conflict",
    );
    await expect(changing().createFolder("", "Photos")).rejects.toThrow(
      "A file or folder named “Photos” already exists here",
    );
  });

  it.each(REFUSED_NAMES)("refuses the name %j", async (name) => {
    expect(await refusalOf(changing().createFolder("", name))).toMatch(
      /^invalid name: /,
    );
    expect(listed()).toEqual([]);
  });

  it("refuses the name of the trash folder at the root only", async () => {
    folderIn(root, "Photos");

    expect(await refusalOf(changing().createFolder("", ".LifeOS-Trash"))).toBe(
      "invalid name: is the name of the trash folder",
    );
    expect(
      (await changing().createFolder("Photos", ".lifeos-trash")).path,
    ).toBe("Photos/.lifeos-trash");
  });

  it("answers not found in a folder that does not exist, and refuses a file as parent", async () => {
    writeIn(root, "notes.txt");

    expect(await refusalOf(changing().createFolder("missing", "a"))).toBe(
      "not_found",
    );
    expect(await refusalOf(changing().createFolder("notes.txt", "a"))).toBe(
      "invalid path: is not a folder",
    );
    expect(await refusalOf(changing().createFolder("..", "a"))).toMatch(
      /^invalid path: /,
    );
  });
});

describe("renaming", () => {
  it("renames a file and a folder in place", async () => {
    writeIn(root, "Photos/beach.jpg", "12345");

    expect(
      await changing().rename("Photos/beach.jpg", "dune.jpg"),
    ).toMatchObject({ name: "dune.jpg", path: "Photos/dune.jpg", size: 5 });
    expect(await changing().rename("Photos", "Pictures")).toMatchObject({
      path: "Pictures",
      kind: "folder",
    });
    expect(read("Pictures/dune.jpg")).toBe("12345");
  });

  it("answers the entry unchanged when the name is the same", async () => {
    writeIn(root, "notes.txt", "abc");

    expect((await changing().rename("notes.txt", "notes.txt")).path).toBe(
      "notes.txt",
    );
    expect(read("notes.txt")).toBe("abc");
    expect(moves).toEqual([]);
  });

  it("tells where a renamed entry went, and nothing when the name is refused", async () => {
    folderIn(root, "Photos/2026");
    folderIn(root, "Videos");

    await changing().rename("Photos/2026", "Summer");
    await refusalOf(changing().rename("Photos", "Videos"));

    expect(moves).toEqual(["Photos/2026 -> Photos/Summer"]);
  });

  it("refuses a name that is taken and changes nothing", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "b.txt", "second");

    expect(await refusalOf(changing().rename("a.txt", "b.txt"))).toBe(
      "conflict",
    );
    expect([read("a.txt"), read("b.txt")]).toEqual(["first", "second"]);
  });

  it.each(REFUSED_NAMES)("refuses the name %j", async (name) => {
    writeIn(root, "a.txt", "first");

    expect(await refusalOf(changing().rename("a.txt", name))).toMatch(
      /^invalid name: /,
    );
    expect(listed()).toEqual(["a.txt"]);
  });

  it("refuses the root, a path outside the drive and a missing entry", async () => {
    expect(await refusalOf(changing().rename("", "drive"))).toBe(
      "invalid path: must not be the root of the drive",
    );
    expect(await refusalOf(changing().rename("../a.txt", "b.txt"))).toMatch(
      /^invalid path: /,
    );
    expect(await refusalOf(changing().rename("missing.txt", "b.txt"))).toBe(
      "not_found",
    );
  });
});

describe("moving", () => {
  beforeEach(() => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "b.txt", "second");
    writeIn(root, "Photos/beach.jpg", "12345");
    folderIn(root, "Archive");
  });

  it("moves files and folders into a folder", async () => {
    const moved = await changing().move(["a.txt", "Photos"], "Archive");

    expect(moved.map((entry) => entry.path)).toEqual([
      "Archive/a.txt",
      "Archive/Photos",
    ]);
    expect(listed()).toEqual(["Archive", "b.txt"]);
    expect(read("Archive/Photos/beach.jpg")).toBe("12345");
  });

  it("moves an entry back to the root", async () => {
    await changing().move(["Photos/beach.jpg"], "");

    expect(read("beach.jpg")).toBe("12345");
    expect(listed("Photos")).toEqual([]);
  });

  it("keeps both with a suffix when the name is taken", async () => {
    writeIn(root, "Archive/a.txt", "already there");
    writeIn(root, "Archive/a (2).txt", "also there");
    folderIn(root, "Archive/Photos");

    const moved = await changing().move(["a.txt", "Photos"], "Archive");

    expect(moved.map((entry) => entry.path)).toEqual([
      "Archive/a (3).txt",
      "Archive/Photos (2)",
    ]);
    expect(read("Archive/a.txt")).toBe("already there");
    expect(read("Archive/a (2).txt")).toBe("also there");
    expect(read("Archive/a (3).txt")).toBe("first");
    expect(read("Archive/Photos (2)/beach.jpg")).toBe("12345");
    expect(moves).toEqual([
      "a.txt -> Archive/a (3).txt",
      "Photos -> Archive/Photos (2)",
    ]);
  });

  it("leaves an entry where it is when it is moved to its own folder", async () => {
    const moved = await changing().move(["a.txt", "Photos/beach.jpg"], "");

    expect(moves).toEqual(["Photos/beach.jpg -> beach.jpg"]);
    expect(moved.map((entry) => entry.path)).toEqual(["a.txt", "beach.jpg"]);
    expect(listed()).toEqual([
      "Archive",
      "Photos",
      "a.txt",
      "b.txt",
      "beach.jpg",
    ]);
  });

  it("refuses a folder moved into itself or under itself", async () => {
    folderIn(root, "Photos/2026");

    expect(await refusalOf(changing().move(["Photos"], "Photos"))).toBe(
      "invalid paths.0: is a folder that cannot go into itself",
    );
    expect(
      await refusalOf(changing().move(["a.txt", "Photos"], "Photos/2026")),
    ).toBe("invalid paths.1: is a folder that cannot go into itself");
    expect(read("a.txt")).toBe("first");
  });

  it.runIf(DRIVE_IGNORES_CASE)(
    "refuses it whatever the case, on a drive that ignores case",
    async () => {
      folderIn(root, "Photos/2026");

      expect(await refusalOf(changing().move(["photos"], "PHOTOS/2026"))).toBe(
        "invalid paths.0: is a folder that cannot go into itself",
      );
    },
  );

  it("changes nothing when one of the entries is missing or refused", async () => {
    expect(
      await refusalOf(changing().move(["a.txt", "missing.txt"], "Archive")),
    ).toBe("not_found");
    expect(
      await refusalOf(changing().move(["a.txt", "../b.txt"], "Archive")),
    ).toMatch(/^invalid paths\.1: /);
    expect(await refusalOf(changing().move(["a.txt", ""], "Archive"))).toBe(
      "invalid paths.1: must not be the root of the drive",
    );

    expect(listed()).toEqual(["Archive", "Photos", "a.txt", "b.txt"]);
    expect(listed("Archive")).toEqual([]);
  });

  it("refuses a destination that is missing, a file, or outside the drive", async () => {
    expect(await refusalOf(changing().move(["a.txt"], "missing"))).toBe(
      "not_found",
    );
    expect(await refusalOf(changing().move(["a.txt"], "b.txt"))).toBe(
      "invalid destination: is not a folder",
    );
    expect(await refusalOf(changing().move(["a.txt"], "../elsewhere"))).toMatch(
      /^invalid destination: /,
    );
    expect(
      await refusalOf(changing().move(["a.txt"], ".lifeos-trash")),
    ).toMatch(/^invalid destination: /);
  });

  it("refuses a destination behind a link that leaves the drive", async () => {
    linkFolder(outside, join(root, "escape"));

    expect(await refusalOf(changing().move(["a.txt"], "escape"))).toBe(
      "not_found",
    );
    expect(readdirSync(outside)).toEqual([]);
    expect(read("a.txt")).toBe("first");
  });
});

describe("copying", () => {
  beforeEach(() => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "Photos/2026/beach.jpg", "12345");
    folderIn(root, "Archive");
  });

  it("copies files and whole folders, and keeps the originals", async () => {
    const copied = await changing().copy(["a.txt", "Photos"], "Archive");

    expect(copied.map((entry) => entry.path)).toEqual([
      "Archive/a.txt",
      "Archive/Photos",
    ]);
    expect(read("Archive/Photos/2026/beach.jpg")).toBe("12345");
    expect(read("a.txt")).toBe("first");
    expect(read("Photos/2026/beach.jpg")).toBe("12345");
  });

  it("keeps both with a suffix, also in the folder the entry is already in", async () => {
    const copied = await changing().copy(["a.txt", "Photos"], "");
    const again = await changing().copy(["a.txt"], "");

    expect(copied.map((entry) => entry.path)).toEqual([
      "a (2).txt",
      "Photos (2)",
    ]);
    expect(again.map((entry) => entry.path)).toEqual(["a (3).txt"]);
    expect(read("a (2).txt")).toBe("first");
    expect(read("Photos (2)/2026/beach.jpg")).toBe("12345");
  });

  it("refuses a folder copied into itself and a missing entry, and copies nothing", async () => {
    expect(await refusalOf(changing().copy(["Photos"], "Photos/2026"))).toBe(
      "invalid paths.0: is a folder that cannot go into itself",
    );
    expect(
      await refusalOf(changing().copy(["a.txt", "missing"], "Archive")),
    ).toBe("not_found");
    expect(listed("Archive")).toEqual([]);
  });
});

describe("uploading", () => {
  it("stores the stream under the name it was given", async () => {
    folderIn(root, "Documents");

    const entry = await changing().upload({
      folder: "Documents",
      name: "notes.txt",
      declaredBytes: 6,
      source: chunksOf("abc", "def"),
    });

    expect(entry).toMatchObject({
      name: "notes.txt",
      path: "Documents/notes.txt",
      kind: "text",
      size: 6,
    });
    expect(read("Documents/notes.txt")).toBe("abcdef");
    expect(partFiles()).toEqual([]);
  });

  it("stores a stream whose length was not announced", async () => {
    const entry = await changing().upload({
      folder: "",
      name: "notes.txt",
      declaredBytes: null,
      source: chunksOf("abc"),
    });

    expect(entry.size).toBe(3);
  });

  it("keeps both with a suffix when the name is taken", async () => {
    writeIn(root, "notes.txt", "already there");

    const second = await changing().upload({
      folder: "",
      name: "notes.txt",
      declaredBytes: 3,
      source: chunksOf("new"),
    });
    const third = await changing().upload({
      folder: "",
      name: "notes.txt",
      declaredBytes: 5,
      source: chunksOf("newer"),
    });

    expect([second.path, third.path]).toEqual([
      "notes (2).txt",
      "notes (3).txt",
    ]);
    expect(read("notes.txt")).toBe("already there");
    expect(read("notes (2).txt")).toBe("new");
    expect(read("notes (3).txt")).toBe("newer");
  });

  it("refuses a file announced as larger than the limit, before reading it", async () => {
    let read = 0;
    async function* counted(): AsyncGenerator<Uint8Array> {
      read += 1;
      yield await Promise.resolve(Buffer.from("x".repeat(11)));
    }

    expect(
      await refusalOf(
        changing({ uploadMaxBytes: 10 }).upload({
          folder: "",
          name: "big.bin",
          declaredBytes: 11,
          source: counted(),
        }),
      ),
    ).toBe("too_large");
    expect(read).toBe(0);
    expect(listed()).toEqual([]);
  });

  it("accepts a file of exactly the limit", async () => {
    const entry = await changing({ uploadMaxBytes: 10 }).upload({
      folder: "",
      name: "fits.bin",
      declaredBytes: 10,
      source: chunksOf("0123456789"),
    });

    expect(entry.size).toBe(10);
  });

  it("stops a stream that turns out larger than the limit and leaves no part behind", async () => {
    expect(
      await refusalOf(
        changing({ uploadMaxBytes: 10 }).upload({
          folder: "",
          name: "big.bin",
          declaredBytes: null,
          source: chunksOf("012345", "678901"),
        }),
      ),
    ).toBe("too_large");
    expect(listed()).toEqual([".lifeos-trash"]);
    expect(partFiles()).toEqual([]);
  });

  it("refuses a file announced as larger than the free space", async () => {
    expect(
      await refusalOf(
        changing({}, new FullDrive(root, clock)).upload({
          folder: "",
          name: "big.bin",
          declaredBytes: 11,
          source: chunksOf("x"),
        }),
      ),
    ).toBe("no_space");
    expect(listed()).toEqual([]);
  });

  it("leaves no part behind when the stream breaks", async () => {
    async function* broken(): AsyncGenerator<Uint8Array> {
      yield await Promise.resolve(Buffer.from("abc"));
      throw new Error("the connection was lost");
    }

    await expect(
      changing().upload({
        folder: "",
        name: "notes.txt",
        declaredBytes: 100,
        source: broken(),
      }),
    ).rejects.toThrow("the connection was lost");
    expect(partFiles()).toEqual([]);
    expect(existsSync(join(root, "notes.txt"))).toBe(false);
  });

  it.each(REFUSED_NAMES)("refuses the name %j", async (name) => {
    expect(
      await refusalOf(
        changing().upload({
          folder: "",
          name,
          declaredBytes: 1,
          source: chunksOf("x"),
        }),
      ),
    ).toMatch(/^invalid name: /);
    expect(listed()).toEqual([]);
  });

  it("refuses a folder that is missing or outside the drive", async () => {
    const upload = { name: "a.txt", declaredBytes: 1, source: chunksOf("x") };

    expect(
      await refusalOf(changing().upload({ ...upload, folder: "missing" })),
    ).toBe("not_found");
    expect(
      await refusalOf(changing().upload({ ...upload, folder: "../x" })),
    ).toMatch(/^invalid path: /);
  });

  it("removes the parts a day old that an interrupted upload left, and keeps the recent ones", async () => {
    const stale = writeIn(root, ".lifeos-trash/uploads/stale.part", "old");
    const recent = writeIn(root, ".lifeos-trash/uploads/recent.part", "new");
    const dayAgo = new Date(NOW.getTime() - 25 * HOUR_MS);
    const hourAgo = new Date(NOW.getTime() - HOUR_MS);
    utimesSync(stale, dayAgo, dayAgo);
    utimesSync(recent, hourAgo, hourAgo);

    await changing().upload({
      folder: "",
      name: "notes.txt",
      declaredBytes: 1,
      source: chunksOf("x"),
    });

    expect(partFiles()).toEqual(["recent.part"]);
  });
});
