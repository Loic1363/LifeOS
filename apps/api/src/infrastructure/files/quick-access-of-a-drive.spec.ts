import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeQuickAccessRepository } from "../../../test/fake-quick-access-repository.js";
import {
  DRIVE_IGNORES_CASE,
  folderIn,
  relative,
  removeFolder,
  temporaryFolder,
  writeIn,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { refusalOf } from "../../../test/refusal.js";
import { SequenceIds } from "../../../test/sequence-ids.js";
import { ChangeFiles } from "../../application/files/change-files.js";
import { DEFAULT_FILES_LIMITS } from "../../application/files/files-limits.js";
import { ManageQuickAccess } from "../../application/files/manage-quick-access.js";
import { ManageTrash } from "../../application/files/manage-trash.js";
import { QUICK_ACCESS_MAX } from "../../domain/files/quick-access.js";
import { NodeFileStore, nameCaseOfPlatform } from "./node-file-store.js";

const NOW = new Date("2026-11-20T19:00:00.000Z");

let root: string;
let repository: FakeQuickAccessRepository;
let store: NodeFileStore;
let quickAccess: ManageQuickAccess;

beforeEach(() => {
  root = temporaryFolder("quick-access");
  repository = new FakeQuickAccessRepository();
  store = new NodeFileStore(root, new FixedClock(NOW));
  quickAccess = new ManageQuickAccess(store, repository);
  folderIn(root, "Photos/2026");
  folderIn(root, "Documents");
  writeIn(root, "notes.txt");
});

afterEach(() => {
  removeFolder(root);
});

function changing(): ChangeFiles {
  return new ChangeFiles(
    store,
    new FixedClock(NOW),
    new SequenceIds(),
    DEFAULT_FILES_LIMITS,
    quickAccess,
  );
}

async function pinnedPaths(): Promise<readonly string[]> {
  return (await quickAccess.list()).map((pin) => pin.path);
}

describe("pinning a folder", () => {
  it("adds it after the others, with its name and its path", async () => {
    await quickAccess.pin("Photos/2026");

    expect(await quickAccess.pin("Documents")).toEqual([
      { id: 1, name: "2026", path: "Photos/2026" },
      { id: 2, name: "Documents", path: "Documents" },
    ]);
  });

  it("keeps one pin for a folder pinned twice", async () => {
    await quickAccess.pin("Documents");

    expect(await quickAccess.pin("Documents")).toHaveLength(1);
    expect(repository.pins).toHaveLength(1);
  });

  it.runIf(DRIVE_IGNORES_CASE)(
    "keeps one pin for a folder pinned twice whatever the case, on a drive that ignores case",
    async () => {
      await quickAccess.pin("Documents");

      expect(await quickAccess.pin("documents")).toHaveLength(1);
      expect(repository.pins).toHaveLength(1);
    },
  );

  it("refuses the root, a file, a missing folder and a path outside the drive", async () => {
    expect(await refusalOf(quickAccess.pin(""))).toBe(
      "invalid path: must not be the root of the drive",
    );
    expect(await refusalOf(quickAccess.pin("notes.txt"))).toBe(
      "invalid path: is not a folder",
    );
    expect(await refusalOf(quickAccess.pin("missing"))).toBe("not_found");
    expect(await refusalOf(quickAccess.pin("../outside"))).toMatch(
      /^invalid path: /,
    );
    expect(await refusalOf(quickAccess.pin(".lifeos-trash"))).toMatch(
      /^invalid path: /,
    );
    expect(repository.pins).toEqual([]);
  });

  it("refuses a pin above the largest number, and says why", async () => {
    for (let index = 0; index < QUICK_ACCESS_MAX; index++) {
      folderIn(root, `Folder ${String(index)}`);
      await quickAccess.pin(`Folder ${String(index)}`);
    }

    expect(await refusalOf(quickAccess.pin("Documents"))).toBe("conflict");
    await expect(quickAccess.pin("Documents")).rejects.toThrow(
      "Quick access holds 50 folders at most",
    );
    expect(await quickAccess.pin("Folder 0")).toHaveLength(QUICK_ACCESS_MAX);
  });
});

describe("unpinning and ordering", () => {
  beforeEach(async () => {
    await quickAccess.pin("Photos");
    await quickAccess.pin("Documents");
    await quickAccess.pin("Photos/2026");
  });

  it("removes one pin and keeps the order of the others", async () => {
    expect((await quickAccess.unpin(2)).map((pin) => pin.path)).toEqual([
      "Photos",
      "Photos/2026",
    ]);
    expect(await refusalOf(quickAccess.unpin(2))).toBe("not_found");
  });

  it("puts the pins in the order that is asked", async () => {
    expect(
      (await quickAccess.reorder([3, 1, 2])).map((pin) => pin.path),
    ).toEqual(["Photos/2026", "Photos", "Documents"]);
  });

  it("refuses an order that does not name every pin once", async () => {
    for (const ids of [[3, 1], [3, 1, 1], [3, 1, 9], []]) {
      expect(await refusalOf(quickAccess.reorder(ids))).toBe(
        "invalid pinIds: must name every pinned folder once",
      );
    }
    expect(await pinnedPaths()).toEqual(["Photos", "Documents", "Photos/2026"]);
  });
});

describe("the pins when the drive changes through LifeOS", () => {
  beforeEach(async () => {
    await quickAccess.pin("Photos");
    await quickAccess.pin("Photos/2026");
    await quickAccess.pin("Documents");
  });

  it("follow a renamed folder and the folders inside it", async () => {
    await changing().rename("Photos", "Pictures");

    expect(await pinnedPaths()).toEqual([
      "Pictures",
      "Pictures/2026",
      "Documents",
    ]);
  });

  it("follow a moved folder, also when it had to take another name", async () => {
    folderIn(root, "Documents/2026");

    await changing().move(["Photos/2026"], "Documents");

    expect(await pinnedPaths()).toEqual([
      "Photos",
      "Documents/2026 (2)",
      "Documents",
    ]);
  });

  it("do not change when a file is renamed or a folder is copied", async () => {
    await changing().rename("notes.txt", "list.txt");
    await changing().copy(["Photos"], "Documents");

    expect(await pinnedPaths()).toEqual(["Photos", "Photos/2026", "Documents"]);
  });

  it("stay for a folder sent to the trash, and work again once it is restored", async () => {
    const trash = new ManageTrash(
      store,
      new FixedClock(NOW),
      new SequenceIds(),
      DEFAULT_FILES_LIMITS,
      () => undefined,
    );

    await trash.trash(["Documents"]);
    expect(await pinnedPaths()).toContain("Documents");
    expect(await store.entry(relative("Documents"))).toBeNull();

    const [item] = await trash.list();
    await trash.restore([item?.id ?? ""]);
    expect((await store.entry(relative("Documents")))?.folder).toBe(true);
  });

  it("are not followed when the folder was renamed outside LifeOS", async () => {
    await store.rename(relative("Documents"), relative("Papers"));

    expect(await pinnedPaths()).toContain("Documents");
  });

  it("do nothing to the store of pins when no pin is concerned", async () => {
    let writes = 0;
    repository.relocate = () => {
      writes += 1;
      return Promise.resolve();
    };
    folderIn(root, "Music");

    await changing().rename("Music", "Sounds");

    expect(writes).toBe(0);
  });
});

describe("the case of names on the drive", () => {
  it("is read from the names of the root", async () => {
    expect(await store.nameCase()).toBe(
      DRIVE_IGNORES_CASE ? "ignored" : "significant",
    );
  });

  it("is read from the folder above when no name of the root has a letter", async () => {
    const bare = temporaryFolder("quick-access-digits");
    try {
      folderIn(bare, "2026");

      expect(
        await new NodeFileStore(bare, new FixedClock(NOW)).nameCase(),
      ).toBe(DRIVE_IGNORES_CASE ? "ignored" : "significant");
    } finally {
      removeFolder(bare);
    }
  });

  it("falls back on the platform when nothing can tell", () => {
    expect(nameCaseOfPlatform("win32")).toBe("ignored");
    expect(nameCaseOfPlatform("darwin")).toBe("ignored");
    expect(nameCaseOfPlatform("linux")).toBe("significant");
  });

  it.runIf(!DRIVE_IGNORES_CASE)(
    "pins two folders whose names differ by their case only, on a drive where case matters",
    async () => {
      folderIn(root, "photos/2026");
      await quickAccess.pin("Photos/2026");

      expect(
        (await quickAccess.pin("photos/2026")).map((pin) => pin.path),
      ).toEqual(["Photos/2026", "photos/2026"]);
    },
  );
});
