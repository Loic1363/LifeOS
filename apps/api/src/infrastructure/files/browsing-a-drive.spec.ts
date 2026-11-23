import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  folderIn,
  linkFolder,
  removeFolder,
  temporaryFolder,
  writeIn,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { refusalOf } from "../../../test/refusal.js";
import { TickingClock } from "../../../test/ticking-clock.js";
import { NodeFileStore } from "./node-file-store.js";
import type { Clock } from "../../application/clock.js";
import { BrowseFiles } from "../../application/files/browse-files.js";
import {
  DEFAULT_FILES_LIMITS,
  type FilesLimits,
} from "../../application/files/files-limits.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");

let root: string;
let outside: string;

beforeEach(() => {
  root = temporaryFolder("browse");
  outside = temporaryFolder("browse-outside");
});

afterEach(() => {
  removeFolder(root);
  removeFolder(outside);
});

function browsing(
  limits: Partial<FilesLimits> = {},
  clock: Clock = new FixedClock(NOW),
): BrowseFiles {
  return new BrowseFiles(new NodeFileStore(root, clock), clock, {
    ...DEFAULT_FILES_LIMITS,
    ...limits,
  });
}

async function collected(content: AsyncIterable<Uint8Array>): Promise<string> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of content) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

describe("listing a folder", () => {
  it("answers each entry with its kind, its size and its date, in the order of the names", async () => {
    writeIn(root, "beach.jpg", "12345");
    writeIn(root, "Notes.txt", "abc");
    folderIn(root, "albums");

    const listing = await browsing().list("", false);

    expect(listing.path).toBe("");
    expect(listing.entries.map((entry) => entry.name)).toEqual([
      "albums",
      "beach.jpg",
      "Notes.txt",
    ]);
    expect(listing.entries[0]).toMatchObject({
      path: "albums",
      kind: "folder",
      size: null,
      mediaType: null,
      thumbnail: false,
    });
    expect(listing.entries[1]).toMatchObject({
      path: "beach.jpg",
      kind: "image",
      size: 5,
      mediaType: "image/jpeg",
      thumbnail: true,
    });
    expect(listing.entries[2]?.modifiedAt).toBeInstanceOf(Date);
    expect(listing.space?.totalBytes).toBeGreaterThan(0);
  });

  it("gives each entry of a folder its path from the root", async () => {
    writeIn(root, "Photos/2026/beach.jpg");

    const listing = await browsing().list("Photos/2026", false);

    expect(listing.path).toBe("Photos/2026");
    expect(listing.entries.map((entry) => entry.path)).toEqual([
      "Photos/2026/beach.jpg",
    ]);
  });

  it("sorts names with numbers as a person would", async () => {
    for (const name of ["page 10.txt", "page 2.txt", "Page 1.txt"]) {
      writeIn(root, name);
    }

    expect(
      (await browsing().list("", false)).entries.map((entry) => entry.name),
    ).toEqual(["Page 1.txt", "page 2.txt", "page 10.txt"]);
  });

  it("leaves out the trash folder, dot files, thumbs.db and desktop.ini", async () => {
    writeIn(root, ".lifeos-trash/items/x/record.json");
    writeIn(root, ".env");
    writeIn(root, "Thumbs.db");
    writeIn(root, "desktop.ini");
    folderIn(root, "$RECYCLE.BIN");
    folderIn(root, ".git");
    writeIn(root, "notes.txt");

    expect(
      (await browsing().list("", false)).entries.map((entry) => entry.name),
    ).toEqual(["notes.txt"]);
  });

  it("shows the hidden entries when asked, but never the trash folder", async () => {
    writeIn(root, ".lifeos-trash/items/x/record.json");
    writeIn(root, ".env");
    writeIn(root, "Thumbs.db");
    writeIn(root, "notes.txt");

    expect(
      (await browsing().list("", true)).entries.map((entry) => entry.name),
    ).toEqual([".env", "notes.txt", "Thumbs.db"]);
  });

  it("does not list a link that leaves the drive", async () => {
    writeIn(outside, "secret.txt");
    writeIn(root, "notes.txt");
    linkFolder(outside, join(root, "escape"));

    expect(
      (await browsing().list("", true)).entries.map((entry) => entry.name),
    ).toEqual(["notes.txt"]);
    expect(await refusalOf(browsing().list("escape", false))).toBe("not_found");
  });

  it("answers not found for a missing folder and refuses a file", async () => {
    writeIn(root, "notes.txt");

    expect(await refusalOf(browsing().list("missing", false))).toBe(
      "not_found",
    );
    expect(await refusalOf(browsing().list("notes.txt", false))).toBe(
      "invalid path: is not a folder",
    );
  });

  it.each(["..", "../outside", "/etc", "C:/Windows", ".lifeos-trash/items"])(
    "refuses the path %j before it touches the drive",
    async (path) => {
      expect(await refusalOf(browsing().list(path, true))).toMatch(
        /^invalid path: /,
      );
    },
  );
});

describe("naming the folders of a folder", () => {
  it("answers the folders only, with their paths, in the order of the names", async () => {
    folderIn(root, "Photos/2026");
    folderIn(root, "Photos/album 10");
    folderIn(root, "Photos/Album 2");
    writeIn(root, "Photos/beach.jpg");

    expect(await browsing().subfolders("Photos", false)).toEqual({
      path: "Photos",
      folders: [
        { name: "2026", path: "Photos/2026" },
        { name: "Album 2", path: "Photos/Album 2" },
        { name: "album 10", path: "Photos/album 10" },
      ],
    });
  });

  it("answers no folder for a folder that only holds files", async () => {
    writeIn(root, "Photos/beach.jpg");

    expect((await browsing().subfolders("Photos", false)).folders).toEqual([]);
  });

  it("leaves out the trash and the hidden folders, unless hidden entries are asked for", async () => {
    folderIn(root, ".lifeos-trash/items");
    folderIn(root, ".git");
    folderIn(root, "$RECYCLE.BIN");
    folderIn(root, "Photos");

    const names = async (hidden: boolean): Promise<readonly string[]> =>
      (await browsing().subfolders("", hidden)).folders.map(
        (folder) => folder.name,
      );

    expect(await names(false)).toEqual(["Photos"]);
    expect(await names(true)).toEqual([".git", "$RECYCLE.BIN", "Photos"]);
  });

  it("never names a link", async () => {
    folderIn(root, "Photos");
    linkFolder(outside, join(root, "escape"));
    linkFolder(join(root, "Photos"), join(root, "shortcut"));

    expect(
      (await browsing().subfolders("", true)).folders.map(
        (folder) => folder.name,
      ),
    ).toEqual(["Photos"]);
  });

  it("answers not found for a missing folder and refuses a file or a path outside the drive", async () => {
    writeIn(root, "notes.txt");

    expect(await refusalOf(browsing().subfolders("missing", false))).toBe(
      "not_found",
    );
    expect(await refusalOf(browsing().subfolders("notes.txt", false))).toBe(
      "invalid path: is not a folder",
    );
    expect(await refusalOf(browsing().subfolders("..", false))).toMatch(
      /^invalid path: /,
    );
  });
});

describe("searching by name", () => {
  beforeEach(() => {
    writeIn(root, "Photos/2026/Été à la mer.jpg");
    writeIn(root, "Photos/2025/mer du nord.png");
    writeIn(root, "Documents/Mercedes.pdf");
    writeIn(root, "Documents/budget.xlsx");
    folderIn(root, "Mer");
  });

  it("finds files and folders under the folder, without case or accents", async () => {
    const outcome = await browsing().search("", "MER", false);

    expect(outcome.results.map((entry) => entry.path).toSorted()).toEqual([
      "Documents/Mercedes.pdf",
      "Mer",
      "Photos/2025/mer du nord.png",
      "Photos/2026/Été à la mer.jpg",
    ]);
    expect(outcome).toMatchObject({ path: "", query: "MER", cut: null });
    expect(
      (await browsing().search("", "ete", false)).results.map(
        (entry) => entry.name,
      ),
    ).toEqual(["Été à la mer.jpg"]);
  });

  it("only looks in the folder it is given and below", async () => {
    const outcome = await browsing().search("Photos", "mer", false);

    expect(outcome.path).toBe("Photos");
    expect(outcome.results.map((entry) => entry.path).toSorted()).toEqual([
      "Photos/2025/mer du nord.png",
      "Photos/2026/Été à la mer.jpg",
    ]);
  });

  it("lists the nearest results first", async () => {
    writeIn(root, "mer.txt");

    const outcome = await browsing().search("", "mer", false);

    expect(
      outcome.results
        .slice(0, 2)
        .map((entry) => entry.path)
        .toSorted(),
    ).toEqual(["Mer", "mer.txt"]);
  });

  it("stays out of the trash and of hidden folders, unless hidden entries are asked for", async () => {
    writeIn(root, ".lifeos-trash/items/x/content/mer.jpg");
    writeIn(root, ".cache/mer.tmp");
    writeIn(root, "Photos/.mer-hidden.jpg");

    const shown = await browsing().search("", "mer", false);
    const withHidden = await browsing().search("", "mer", true);

    expect(shown.results).toHaveLength(4);
    expect(withHidden.results.map((entry) => entry.path)).toEqual(
      expect.arrayContaining([".cache/mer.tmp", "Photos/.mer-hidden.jpg"]),
    );
    expect(withHidden.results).toHaveLength(6);
  });

  it("never follows a link", async () => {
    writeIn(outside, "mer secrète.txt");
    linkFolder(outside, join(root, "escape"));
    linkFolder(join(root, "Photos"), join(root, "loop"));

    const outcome = await browsing().search("", "mer", true);

    expect(outcome.results).toHaveLength(4);
    expect(
      outcome.results.every(
        (entry) =>
          !entry.path.startsWith("escape") && !entry.path.startsWith("loop"),
      ),
    ).toBe(true);
  });

  it("stops at the largest number of results and says so", async () => {
    const outcome = await browsing({ searchMaxResults: 2 }).search(
      "",
      "mer",
      false,
    );

    expect(outcome.results).toHaveLength(2);
    expect(outcome.cut).toBe("count");
  });

  it("stops at the time limit and says so", async () => {
    const outcome = await browsing(
      { searchTimeLimitMs: 40 },
      new TickingClock(NOW, 10),
    ).search("", "mer", false);

    expect(outcome.cut).toBe("time");
    expect(outcome.results.length).toBeLessThan(4);
    expect(outcome.elapsedMs).toBeGreaterThanOrEqual(40);
  });

  it("says how long it took", async () => {
    const outcome = await browsing({}, new TickingClock(NOW, 1)).search(
      "Documents",
      "budget",
      false,
    );

    expect(outcome.cut).toBeNull();
    expect(outcome.elapsedMs).toBeGreaterThan(0);
  });

  it("answers not found for a missing folder", async () => {
    expect(await refusalOf(browsing().search("missing", "mer", false))).toBe(
      "not_found",
    );
  });
});

describe("reading a file", () => {
  it("describes the file before it is sent", async () => {
    writeIn(root, "Documents/bill.pdf", "%PDF-1.7");

    expect(await browsing().file("Documents/bill.pdf")).toMatchObject({
      name: "bill.pdf",
      kind: "pdf",
      mediaType: "application/pdf",
      size: 8,
    });
    expect(
      await collected(browsing().content("Documents/bill.pdf", null)),
    ).toBe("%PDF-1.7");
    expect(
      await collected(
        browsing().content("Documents/bill.pdf", { start: 1, end: 3 }),
      ),
    ).toBe("PDF");
  });

  it("refuses a folder and the root, and answers not found for a missing file", async () => {
    folderIn(root, "Documents");

    expect(await refusalOf(browsing().file("Documents"))).toBe(
      "invalid path: is a folder, not a file",
    );
    expect(await refusalOf(browsing().file(""))).toBe(
      "invalid path: is a folder, not a file",
    );
    expect(await refusalOf(browsing().file("Documents/missing.pdf"))).toBe(
      "not_found",
    );
  });

  it("previews a text file as UTF-8, without its byte order mark", async () => {
    writeIn(root, "notes.txt", "\uFEFFÉté\nà la mer");

    expect(await browsing().text("notes.txt")).toEqual({
      path: "notes.txt",
      text: "Été\nà la mer",
    });
  });

  it("previews a text file of the largest size and refuses one byte more", async () => {
    writeIn(root, "fits.txt", "a".repeat(64));
    writeIn(root, "large.txt", "a".repeat(65));

    const browse = browsing({ textPreviewMaxBytes: 64 });

    expect((await browse.text("fits.txt")).text).toHaveLength(64);
    expect(await refusalOf(browse.text("large.txt"))).toBe("too_large");
  });

  it("refuses to preview a file that is not text, or a folder", async () => {
    writeIn(root, "program.bin", Buffer.from([1, 2, 0, 3]));
    folderIn(root, "Documents");

    expect(await refusalOf(browsing().text("program.bin"))).toBe(
      "invalid path: is not a text file",
    );
    expect(await refusalOf(browsing().text("Documents"))).toBe(
      "invalid path: is a folder, not a file",
    );
  });
});
