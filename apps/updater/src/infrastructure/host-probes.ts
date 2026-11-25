import { randomBytes } from "node:crypto";
import { readFile, readdir, statfs } from "node:fs/promises";
import { join } from "node:path";
import { BACKUP_NAME_PATTERN, type DiskSpace } from "@lifeos/contracts";
import { z } from "zod";
import type { ShelvedBackup } from "../domain/update-plan.ts";
import type {
  ApiHealth,
  BackupShelf,
  Disk,
  RandomHex,
} from "../application/ports.ts";

const manifestSchema = z.object({
  kind: z.string(),
  createdAt: z.string(),
  migration: z
    .object({ latest: z.string().nullable(), applied: z.number().int() })
    .nullable()
    .optional(),
  update: z.object({ from: z.string(), to: z.string() }).optional(),
});

export class FolderBackupShelf implements BackupShelf {
  private readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
  }

  async list(): Promise<ShelvedBackup[]> {
    let names: string[];
    try {
      names = await readdir(this.folder);
    } catch {
      return [];
    }
    const shelved: ShelvedBackup[] = [];
    for (const name of names.filter((candidate) =>
      BACKUP_NAME_PATTERN.test(candidate),
    )) {
      try {
        const manifest = manifestSchema.parse(
          JSON.parse(
            await readFile(join(this.folder, name, "manifest.json"), "utf8"),
          ),
        );
        shelved.push({
          name,
          kind: manifest.kind,
          createdAt: new Date(manifest.createdAt),
          migration: manifest.migration ?? null,
          update: manifest.update ?? null,
        });
      } catch {
        continue;
      }
    }
    return shelved;
  }
}

export class StatfsDisk implements Disk {
  private readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
  }

  async dataDisk(): Promise<DiskSpace | null> {
    try {
      const stats = await statfs(this.folder);
      return {
        freeBytes: Math.floor(stats.bavail * stats.bsize),
        totalBytes: Math.floor(stats.blocks * stats.bsize),
      };
    } catch {
      return null;
    }
  }
}

const healthSchema = z.object({ version: z.string() });

export class HttpApiHealth implements ApiHealth {
  private readonly url: string;

  constructor(url: string) {
    this.url = url;
  }

  async version(): Promise<string | null> {
    try {
      const response = await fetch(this.url, {
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) {
        return null;
      }
      return healthSchema.parse(await response.json()).version;
    } catch {
      return null;
    }
  }
}

export const randomHex: RandomHex = {
  next: () => randomBytes(2).toString("hex"),
};
