import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  DRIVE_IGNORES_CASE,
  folderIn,
  removeFolder,
  temporaryFolder,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { SequenceIds } from "../../../test/sequence-ids.js";
import { ChangeFiles } from "../../application/files/change-files.js";
import { DEFAULT_FILES_LIMITS } from "../../application/files/files-limits.js";
import { ManageQuickAccess } from "../../application/files/manage-quick-access.js";
import { NodeFileStore } from "../files/node-file-store.js";
import { PrismaQuickAccessRepository } from "./prisma-quick-access-repository.js";

const NOW = new Date("2026-11-20T19:00:00.000Z");

const prisma = createTestPrismaClient();
const repository = new PrismaQuickAccessRepository(prisma);

async function paths(): Promise<readonly string[]> {
  return (await repository.list()).map((pin) => pin.path);
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("PrismaQuickAccessRepository", () => {
  it("is empty at first", async () => {
    expect(await repository.list()).toEqual([]);
  });

  it("lists the pins in the order they were added", async () => {
    await repository.add("Photos/2026");
    await repository.add("Documents");
    await repository.add("Music");

    expect(await repository.list()).toEqual([
      { id: 1, path: "Photos/2026" },
      { id: 2, path: "Documents" },
      { id: 3, path: "Music" },
    ]);
  });

  it("refuses the same path twice, and leaves the case to Quick access", async () => {
    await repository.add("Documents");

    await expect(repository.add("Documents")).rejects.toThrow();
    await repository.add("documents");
    expect(await paths()).toEqual(["Documents", "documents"]);
  });

  it("stores a path of the largest length", async () => {
    const longest = Array.from({ length: 16 }, () => "a".repeat(255)).join("/");

    await repository.add(longest);

    expect(await paths()).toEqual([longest]);
  });

  it("removes one pin and says whether it was there", async () => {
    await repository.add("Photos");
    await repository.add("Documents");

    expect(await repository.remove(1)).toBe(true);
    expect(await repository.remove(1)).toBe(false);
    expect(await paths()).toEqual(["Documents"]);
  });

  it("adds a new pin after the others once pins were removed and reordered", async () => {
    await repository.add("A");
    await repository.add("B");
    await repository.add("C");
    await repository.reorder([3, 1, 2]);
    await repository.remove(2);

    await repository.add("D");

    expect(await paths()).toEqual(["C", "A", "D"]);
  });

  it("puts the pins in the order that is asked", async () => {
    await repository.add("A");
    await repository.add("B");
    await repository.add("C");

    await repository.reorder([2, 3, 1]);

    expect(await paths()).toEqual(["B", "C", "A"]);
  });

  it("writes the new paths of moved pins and removes the dropped ones at once", async () => {
    await repository.add("Old/Photos");
    await repository.add("Photos");
    await repository.add("Old/Photos/2026");

    await repository.relocate([{ id: 3, path: "Photos/2026" }], [1]);

    expect(await repository.list()).toEqual([
      { id: 2, path: "Photos" },
      { id: 3, path: "Photos/2026" },
    ]);
  });

  it("lets a pin take the path a dropped pin held", async () => {
    await repository.add("Documents");
    await repository.add("Papers");

    await repository.relocate([{ id: 2, path: "Documents" }], [1]);

    expect(await repository.list()).toEqual([{ id: 2, path: "Documents" }]);
  });

  it("is empty again once the test database is emptied", async () => {
    await repository.add("Documents");

    await truncateAll(prisma);

    expect(await repository.list()).toEqual([]);
  });
});

describe("Quick access on the database", () => {
  async function pinTwiceAndRename(secondPin: string): Promise<unknown> {
    const root = temporaryFolder("quick-access-database");
    try {
      folderIn(root, "Photos/2026");
      const store = new NodeFileStore(root, new FixedClock(NOW));
      const quickAccess = new ManageQuickAccess(store, repository);
      const changing = new ChangeFiles(
        store,
        new FixedClock(NOW),
        new SequenceIds(),
        DEFAULT_FILES_LIMITS,
        quickAccess,
      );

      await quickAccess.pin("Photos/2026");
      await quickAccess.pin(secondPin);
      await changing.rename("Photos", "Pictures");
      return await quickAccess.list();
    } finally {
      removeFolder(root);
    }
  }

  it("pins a folder of the drive once and follows it when it is renamed", async () => {
    expect(await pinTwiceAndRename("Photos/2026")).toEqual([
      { id: 1, name: "2026", path: "Pictures/2026" },
    ]);
  });

  it.runIf(DRIVE_IGNORES_CASE)(
    "pins it once whatever the case, on a drive that ignores case",
    async () => {
      expect(await pinTwiceAndRename("photos/2026")).toEqual([
        { id: 1, name: "2026", path: "Pictures/2026" },
      ]);
    },
  );
});
