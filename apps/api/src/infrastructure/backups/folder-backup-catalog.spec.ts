import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FolderBackupCatalog } from "./folder-backup-catalog.js";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "lifeos-backups-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

function backupFolder(name: string, files: Record<string, number>): void {
  mkdirSync(join(folder, name));
  for (const [file, size] of Object.entries(files)) {
    writeFileSync(join(folder, name, file), Buffer.alloc(size));
  }
}

describe("FolderBackupCatalog", () => {
  it("lists the complete backups with the size of their files", async () => {
    backupFolder("lifeos-2026-11-24T02-30-00Z-daily", {
      "database.sql.gz": 1500,
      "overrides.tar.gz": 300,
      "manifest.json": 200,
    });
    backupFolder("lifeos-2026-11-24T10-00-00Z-manual.partial", {
      "database.sql.gz": 99,
    });
    backupFolder("import", { "lifeos-export.sql.gz": 99 });
    writeFileSync(join(folder, "lifeos-2026-11-23T02-30-00Z-daily"), "a file");

    expect(await new FolderBackupCatalog(folder).list()).toEqual([
      {
        name: "lifeos-2026-11-24T02-30-00Z-daily",
        kind: "daily",
        createdAt: new Date("2026-11-24T02:30:00Z"),
        sizeBytes: 2000,
      },
    ]);
  });

  it("answers no backup when the folder does not exist", async () => {
    expect(
      await new FolderBackupCatalog(join(folder, "missing")).list(),
    ).toEqual([]);
  });
});
