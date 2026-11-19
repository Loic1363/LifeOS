import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  folderIn,
  linkFolder,
  relative,
  removeFolder,
  temporaryFolder,
  writeIn,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { refusalOf } from "../../../test/refusal.js";
import { ROOT_PATH, trashPath } from "../../domain/files/relative-path.js";
import { NodeFileStore } from "./node-file-store.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");
const ON_POSIX = process.platform !== "win32";

let root: string;
let outside: string;
let clock: FixedClock;
let store: NodeFileStore;

beforeEach(() => {
  root = temporaryFolder("store");
  outside = temporaryFolder("outside");
  clock = new FixedClock(NOW);
  store = new NodeFileStore(root, clock);
});

afterEach(() => {
  removeFolder(root);
  removeFolder(outside);
});

async function collected(content: AsyncIterable<Uint8Array>): Promise<string> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of content) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function* chunksOf(...texts: string[]): AsyncGenerator<Uint8Array> {
  for (const text of texts) {
    yield await Promise.resolve(Buffer.from(text));
  }
}

function namesOf(entries: readonly { readonly name: string }[]): string[] {
  return entries.map((entry) => entry.name).toSorted();
}

describe("reading the drive", () => {
  it("describes the root, a folder and a file", async () => {
    writeIn(root, "Photos/beach.jpg", "12345");

    expect(await store.entry(ROOT_PATH)).toMatchObject({
      name: "",
      folder: true,
      size: null,
    });
    expect(await store.entry(relative("Photos"))).toMatchObject({
      name: "Photos",
      folder: true,
      size: null,
    });
    const file = await store.entry(relative("Photos/beach.jpg"));
    expect(file).toMatchObject({ name: "beach.jpg", folder: false, size: 5 });
    expect(file?.modifiedAt.getTime()).toBe(
      Math.round(statSync(join(root, "Photos", "beach.jpg")).mtimeMs),
    );
    expect(await store.entry(relative("Photos/missing.jpg"))).toBeNull();
    expect(await store.entry(relative("nowhere/at/all"))).toBeNull();
  });

  it("lists a folder with the size and the date of each entry", async () => {
    writeIn(root, "a.txt", "abc");
    writeIn(root, "Photos/beach.jpg", "12345");
    folderIn(root, "Empty");

    const entries = await store.list(ROOT_PATH);

    expect(namesOf(entries)).toEqual(["Empty", "Photos", "a.txt"]);
    expect(entries.find((entry) => entry.name === "a.txt")).toMatchObject({
      folder: false,
      size: 3,
    });
    expect(namesOf(await store.list(relative("Photos")))).toEqual([
      "beach.jpg",
    ]);
    expect(await store.list(relative("Empty"))).toEqual([]);
  });

  it("names what a folder holds without reading each entry", async () => {
    writeIn(root, "a.txt");
    folderIn(root, "Photos");

    expect(
      [...(await store.names(ROOT_PATH))].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    ).toEqual([
      { name: "a.txt", kind: "file" },
      { name: "Photos", kind: "folder" },
    ]);
  });

  it("answers not found for a folder that does not exist, and for a file taken for a folder", async () => {
    writeIn(root, "a.txt");

    expect(await refusalOf(store.list(relative("missing")))).toBe("not_found");
    expect(await refusalOf(store.names(relative("missing")))).toBe("not_found");
    expect(await refusalOf(store.list(relative("a.txt")))).toBe("not_found");
  });

  it.runIf(ON_POSIX)(
    "does not list an entry whose name could not be asked for",
    async () => {
      writeFileSync(join(root, "a:b.txt"), "");
      writeFileSync(join(root, "ends with a dot."), "");
      writeIn(root, "fine.txt");

      expect(namesOf(await store.list(ROOT_PATH))).toEqual(["fine.txt"]);
      expect((await store.names(ROOT_PATH)).map((item) => item.name)).toEqual([
        "fine.txt",
      ]);
    },
  );

  it("reads a whole file, or one part of it", async () => {
    writeIn(root, "notes.txt", "0123456789");

    expect(await collected(store.read(relative("notes.txt"), null))).toBe(
      "0123456789",
    );
    expect(
      await collected(store.read(relative("notes.txt"), { start: 2, end: 5 })),
    ).toBe("2345");
    expect(
      Buffer.from(await store.readWhole(relative("notes.txt"), 10)).toString(),
    ).toBe("0123456789");
  });

  it("refuses to read at once a file larger than the limit it was given", async () => {
    writeIn(root, "notes.txt", "0123456789");
    folderIn(root, "Photos");

    expect(await refusalOf(store.readWhole(relative("notes.txt"), 9))).toBe(
      "too_large",
    );
    expect(await refusalOf(store.readWhole(relative("missing.txt"), 9))).toBe(
      "not_found",
    );
    expect(await refusalOf(store.readWhole(relative("Photos"), 9))).toBe(
      "not_found",
    );
  });

  it("gives the free and the total space of the drive", async () => {
    const space = await store.space();

    expect(space).not.toBeNull();
    expect(space?.totalBytes).toBeGreaterThan(0);
    expect(space?.freeBytes).toBeLessThanOrEqual(space?.totalBytes ?? 0);
  });
});

describe("changing the drive", () => {
  it("creates a folder once, and says so when the name is taken", async () => {
    writeIn(root, "a.txt");

    expect(await store.createFolder(relative("Photos"))).toBe(true);
    expect(await store.createFolder(relative("Photos"))).toBe(false);
    expect(await store.createFolder(relative("a.txt"))).toBe(false);
    expect(statSync(join(root, "Photos")).isDirectory()).toBe(true);
    expect(await refusalOf(store.createFolder(relative("no/parent")))).toBe(
      "not_found",
    );
  });

  it("makes sure a folder and its parents exist", async () => {
    await store.ensureFolder(relative("a/b/c"));
    await store.ensureFolder(relative("a/b/c"));

    expect(statSync(join(root, "a", "b", "c")).isDirectory()).toBe(true);
  });

  it("renames a file and a folder", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "Photos/beach.jpg", "12345");

    expect(await store.rename(relative("a.txt"), relative("b.txt"))).toBe(true);
    expect(await store.rename(relative("Photos"), relative("Pictures"))).toBe(
      true,
    );

    expect(readdirSync(root).toSorted()).toEqual(["Pictures", "b.txt"]);
    expect(readFileSync(join(root, "b.txt"), "utf8")).toBe("first");
    expect(readFileSync(join(root, "Pictures", "beach.jpg"), "utf8")).toBe(
      "12345",
    );
  });

  it("moves an entry to another folder with the same call", async () => {
    writeIn(root, "a.txt", "first");
    folderIn(root, "Photos");

    expect(
      await store.rename(relative("a.txt"), relative("Photos/a.txt")),
    ).toBe(true);

    expect(readFileSync(join(root, "Photos", "a.txt"), "utf8")).toBe("first");
    expect(existsSync(join(root, "a.txt"))).toBe(false);
  });

  it("never replaces what holds the new name", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "b.txt", "second");
    writeIn(root, "Photos/beach.jpg", "12345");
    folderIn(root, "Empty");

    expect(await store.rename(relative("a.txt"), relative("b.txt"))).toBe(
      false,
    );
    expect(await store.rename(relative("a.txt"), relative("Empty"))).toBe(
      false,
    );
    expect(await store.rename(relative("Photos"), relative("Empty"))).toBe(
      false,
    );
    expect(await store.rename(relative("Photos"), relative("b.txt"))).toBe(
      false,
    );

    expect(readFileSync(join(root, "a.txt"), "utf8")).toBe("first");
    expect(readFileSync(join(root, "b.txt"), "utf8")).toBe("second");
    expect(readdirSync(join(root, "Empty"))).toEqual([]);
    expect(readdirSync(join(root, "Photos"))).toEqual(["beach.jpg"]);
  });

  it("changes only the case of a name", async () => {
    writeIn(root, "notes.txt", "first");

    expect(
      await store.rename(relative("notes.txt"), relative("Notes.txt")),
    ).toBe(true);

    expect(readdirSync(root)).toEqual(["Notes.txt"]);
    expect(readFileSync(join(root, "Notes.txt"), "utf8")).toBe("first");
  });

  it("answers not found when what is renamed does not exist, and leaves nothing behind", async () => {
    expect(
      await refusalOf(store.rename(relative("a.txt"), relative("b.txt"))),
    ).toBe("not_found");
    expect(readdirSync(root)).toEqual([]);
  });

  it("copies a file and never replaces another", async () => {
    writeIn(root, "a.txt", "first");
    writeIn(root, "b.txt", "second");

    expect(await store.copy(relative("a.txt"), relative("c.txt"))).toBe(true);
    expect(await store.copy(relative("a.txt"), relative("b.txt"))).toBe(false);

    expect(readFileSync(join(root, "c.txt"), "utf8")).toBe("first");
    expect(readFileSync(join(root, "a.txt"), "utf8")).toBe("first");
    expect(readFileSync(join(root, "b.txt"), "utf8")).toBe("second");
  });

  it("copies a folder with everything under it", async () => {
    writeIn(root, "Photos/2026/beach.jpg", "12345");
    writeIn(root, "Photos/readme.txt", "hello");
    folderIn(root, "Photos/Empty");
    folderIn(root, "Taken");

    expect(await store.copy(relative("Photos"), relative("Copy"))).toBe(true);
    expect(await store.copy(relative("Photos"), relative("Taken"))).toBe(false);

    expect(readFileSync(join(root, "Copy", "2026", "beach.jpg"), "utf8")).toBe(
      "12345",
    );
    expect(readdirSync(join(root, "Copy")).toSorted()).toEqual([
      "2026",
      "Empty",
      "readme.txt",
    ]);
    expect(readdirSync(join(root, "Taken"))).toEqual([]);
    expect(readdirSync(join(root, "Photos")).toSorted()).toEqual([
      "2026",
      "Empty",
      "readme.txt",
    ]);
  });

  it("writes a new file and refuses to write over one", async () => {
    await store.write(relative("record.json"), Buffer.from("{}"));

    expect(readFileSync(join(root, "record.json"), "utf8")).toBe("{}");
    await expect(
      store.write(relative("record.json"), Buffer.from("other")),
    ).rejects.toThrow();
    expect(readFileSync(join(root, "record.json"), "utf8")).toBe("{}");
  });

  it("receives a stream chunk by chunk and answers its size", async () => {
    const size = await store.receive(
      relative("upload.part"),
      chunksOf("abc", "def", "g"),
      100,
    );

    expect(size).toBe(7);
    expect(readFileSync(join(root, "upload.part"), "utf8")).toBe("abcdefg");
  });

  it("stops a stream that passes the limit and leaves nothing behind", async () => {
    expect(
      await refusalOf(
        store.receive(relative("upload.part"), chunksOf("abc", "def", "g"), 6),
      ),
    ).toBe("too_large");
    expect(readdirSync(root)).toEqual([]);
  });

  it("leaves nothing behind when the stream breaks", async () => {
    async function* broken(): AsyncGenerator<Uint8Array> {
      yield await Promise.resolve(Buffer.from("abc"));
      throw new Error("the connection was lost");
    }

    await expect(
      store.receive(relative("upload.part"), broken(), 100),
    ).rejects.toThrow("the connection was lost");
    expect(readdirSync(root)).toEqual([]);
  });

  it("never receives over an existing file", async () => {
    writeIn(root, "upload.part", "kept");

    await expect(
      store.receive(relative("upload.part"), chunksOf("abc"), 100),
    ).rejects.toThrow();
    expect(readFileSync(join(root, "upload.part"), "utf8")).toBe("kept");
  });

  it("discards only what is inside the trash folder", async () => {
    writeIn(root, ".lifeos-trash/items/x/content/a.txt", "gone");
    writeIn(root, "a.txt", "kept");

    await store.discard(trashPath(".lifeos-trash", "items", "x"));
    await store.discard(trashPath(".lifeos-trash", "items", "never-there"));

    expect(readdirSync(join(root, ".lifeos-trash", "items"))).toEqual([]);
    await expect(store.discard(relative("a.txt"))).rejects.toThrow(
      /inside the trash folder/,
    );
    await expect(store.discard(trashPath(".lifeos-trash"))).rejects.toThrow(
      /inside the trash folder/,
    );
    await expect(store.discard(ROOT_PATH)).rejects.toThrow(
      /inside the trash folder/,
    );
    expect(readFileSync(join(root, "a.txt"), "utf8")).toBe("kept");
  });
});

describe("a link that points outside the drive", () => {
  beforeEach(() => {
    writeIn(outside, "secret.txt", "secret");
    folderIn(outside, "deep");
    writeIn(root, "Photos/beach.jpg", "12345");
    linkFolder(outside, join(root, "escape"));
    linkFolder(outside, join(root, "Photos", "nested-escape"));
  });

  it("is not listed", async () => {
    expect(namesOf(await store.list(ROOT_PATH))).toEqual(["Photos"]);
    expect(namesOf(await store.list(relative("Photos")))).toEqual([
      "beach.jpg",
    ]);
  });

  it("is named as a link, so that a search does not enter it", async () => {
    expect(await store.names(ROOT_PATH)).toContainEqual({
      name: "escape",
      kind: "link",
    });
  });

  it("is refused, with everything behind it", async () => {
    expect(await store.entry(relative("escape"))).toBeNull();
    expect(await store.entry(relative("escape/secret.txt"))).toBeNull();
    expect(await store.entry(relative("Photos/nested-escape/deep"))).toBeNull();
    expect(await refusalOf(store.list(relative("escape")))).toBe("not_found");
    expect(await refusalOf(store.names(relative("escape")))).toBe("not_found");
    expect(
      await refusalOf(
        collected(store.read(relative("escape/secret.txt"), null)),
      ),
    ).toBe("not_found");
    expect(
      await refusalOf(store.readWhole(relative("escape/secret.txt"), 100)),
    ).toBe("not_found");
  });

  it("cannot be written through", async () => {
    expect(await refusalOf(store.createFolder(relative("escape/new")))).toBe(
      "not_found",
    );
    expect(await refusalOf(store.ensureFolder(relative("escape/a/b")))).toBe(
      "not_found",
    );
    expect(
      await refusalOf(
        store.write(relative("escape/new.txt"), Buffer.from("x")),
      ),
    ).toBe("not_found");
    expect(
      await refusalOf(
        store.receive(relative("escape/new.part"), chunksOf("x"), 10),
      ),
    ).toBe("not_found");
    expect(
      await refusalOf(
        store.rename(
          relative("Photos/beach.jpg"),
          relative("escape/beach.jpg"),
        ),
      ),
    ).toBe("not_found");
    expect(
      await refusalOf(
        store.copy(relative("Photos/beach.jpg"), relative("escape/beach.jpg")),
      ),
    ).toBe("not_found");
    expect(
      await refusalOf(
        store.rename(relative("escape/secret.txt"), relative("stolen.txt")),
      ),
    ).toBe("not_found");
    expect(
      await refusalOf(
        store.copy(relative("escape/secret.txt"), relative("stolen.txt")),
      ),
    ).toBe("not_found");

    expect(readdirSync(outside).toSorted()).toEqual(["deep", "secret.txt"]);
    expect(existsSync(join(root, "stolen.txt"))).toBe(false);
    expect(readFileSync(join(root, "Photos", "beach.jpg"), "utf8")).toBe(
      "12345",
    );
  });

  it("is not followed by the copy of the folder that holds it", async () => {
    expect(await store.copy(relative("Photos"), relative("Copy"))).toBe(true);

    expect(readdirSync(join(root, "Copy"))).toEqual(["beach.jpg"]);
    expect(readdirSync(outside).toSorted()).toEqual(["deep", "secret.txt"]);
  });
});

describe("a link that stays inside the drive", () => {
  it("is listed and read as the folder it points to", async () => {
    writeIn(root, "Photos/beach.jpg", "12345");
    linkFolder(join(root, "Photos"), join(root, "Shortcut"));

    expect(namesOf(await store.list(ROOT_PATH))).toEqual([
      "Photos",
      "Shortcut",
    ]);
    expect(await store.entry(relative("Shortcut"))).toMatchObject({
      folder: true,
    });
    expect(
      await collected(store.read(relative("Shortcut/beach.jpg"), null)),
    ).toBe("12345");
  });
});

describe("a drive that cannot be reached", () => {
  it("is refused at once for ten seconds after a failure, then tried again", async () => {
    const missing = join(root, "not-mounted");
    const unreachable = new NodeFileStore(missing, clock);

    expect(await refusalOf(unreachable.entry(ROOT_PATH))).toBe("unreachable");
    mkdirSync(missing);
    expect(await refusalOf(unreachable.list(ROOT_PATH))).toBe("unreachable");
    clock.moveTo(new Date(NOW.getTime() + 9_999));
    expect(await refusalOf(unreachable.space())).toBe("unreachable");

    clock.moveTo(new Date(NOW.getTime() + 10_000));

    expect(await unreachable.list(ROOT_PATH)).toEqual([]);
  });

  it("is a root that is a file, too", async () => {
    const file = writeIn(root, "a.txt");

    expect(
      await refusalOf(new NodeFileStore(file, clock).entry(ROOT_PATH)),
    ).toBe("unreachable");
  });
});
