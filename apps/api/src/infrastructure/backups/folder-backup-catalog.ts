import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type {
  BackupCatalog,
  StoredBackup,
} from "../../application/about/about-ports.js";
import { readBackupName } from "../../domain/backups/backup-name.js";

async function folderSize(folder: string): Promise<number> {
  const entries = await readdir(folder, { withFileTypes: true });
  const sizes = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => (await stat(join(folder, entry.name))).size),
  );
  return sizes.reduce((total, size) => total + size, 0);
}

function isMissing(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export class FolderBackupCatalog implements BackupCatalog {
  private readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
  }

  async list(): Promise<StoredBackup[]> {
    let entries;
    try {
      entries = await readdir(this.folder, { withFileTypes: true });
    } catch (error) {
      if (isMissing(error)) {
        return [];
      }
      throw error;
    }
    const backups = await Promise.all(
      entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => readBackupName(entry.name))
        .filter((identity) => identity !== null)
        .map(async (identity) => ({
          ...identity,
          sizeBytes: await folderSize(join(this.folder, identity.name)),
        })),
    );
    return backups;
  }
}
