import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import type { StoredBackup } from "../../src/application/about/about-ports.ts";
import { latestBackup } from "../../src/domain/backups/backup-freshness.ts";
import {
  type BackupKind,
  PARTIAL_SUFFIX,
  backupNameOf,
  newestFirst,
  readBackupName,
} from "../../src/domain/backups/backup-name.ts";
import { backupsToRemove } from "../../src/domain/backups/backup-retention.ts";
import { FolderBackupCatalog } from "../../src/infrastructure/backups/folder-backup-catalog.ts";
import { migrationLevelOf } from "./database-admin.ts";
import type { PostgresClient } from "./postgres-client.ts";
import { runIntoGzipFile } from "./processes.ts";

export const DATABASE_FILE = "database.sql.gz";
export const OVERRIDES_FILE = "overrides.tar.gz";
export const MANIFEST_FILE = "manifest.json";
export const OVERRIDE_ENTRIES = ["config", "artwork"] as const;

export interface UpdateLink {
  readonly from: string;
  readonly to: string;
}

export interface BackupRequest {
  readonly client: PostgresClient;
  readonly database: string;
  readonly backupsFolder: string;
  readonly overridesFolder: string | null;
  readonly kind: BackupKind;
  readonly version: string;
  readonly now: Date;
  readonly update?: UpdateLink;
}

export interface TakenBackup {
  readonly name: string;
  readonly folder: string;
  readonly sizeBytes: number;
  readonly createdAt: Date;
}

export function dumpArguments(): string[] {
  return ["--no-owner", "--no-privileges", "--format=plain"];
}

export async function dumpDatabase(
  client: PostgresClient,
  database: string,
  file: string,
): Promise<void> {
  await runIntoGzipFile(
    client.invocation("pg_dump", database, dumpArguments(), {
      readOnly: true,
    }),
    file,
  );
}

async function holdsFiles(folder: string): Promise<boolean> {
  try {
    return (await readdir(folder)).length > 0;
  } catch {
    return false;
  }
}

async function overrideEntriesIn(folder: string): Promise<string[]> {
  const present: string[] = [];
  for (const entry of OVERRIDE_ENTRIES) {
    if (await holdsFiles(join(folder, entry))) {
      present.push(entry);
    }
  }
  return present;
}

function runTar(args: readonly string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("tar", [...args], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(`tar failed (exit code ${String(code)}): ${stderr.trim()}`),
        );
      }
    });
  });
}

async function filesBelow(root: string, entry: string): Promise<string[]> {
  const found = await readdir(join(root, entry), {
    recursive: true,
    withFileTypes: true,
  });
  return found
    .filter((item) => item.isFile())
    .map((item) =>
      relative(root, join(item.parentPath, item.name)).split(sep).join("/"),
    )
    .sort();
}

async function archiveOverrides(
  overridesFolder: string,
  file: string,
): Promise<boolean> {
  const files: string[] = [];
  for (const entry of await overrideEntriesIn(overridesFolder)) {
    files.push(...(await filesBelow(overridesFolder, entry)));
  }
  if (files.length === 0) {
    return false;
  }
  const listFolder = await mkdtemp(join(tmpdir(), "lifeos-overrides-"));
  try {
    const list = join(listFolder, "files.txt");
    await writeFile(list, `${files.join("\n")}\n`);
    await runTar([
      "-czf",
      file,
      "-C",
      overridesFolder,
      "--no-recursion",
      "--files-from",
      list,
    ]);
  } finally {
    await rm(listFolder, { recursive: true, force: true });
  }
  return true;
}

export async function extractOverrides(
  archive: string,
  overridesFolder: string,
): Promise<void> {
  await runTar([
    "-xzf",
    archive,
    "-C",
    overridesFolder,
    "--no-same-owner",
    "--no-same-permissions",
    "-m",
  ]);
}

async function filesOf(folder: string): Promise<Record<string, number>> {
  const sizes: Record<string, number> = {};
  for (const name of (await readdir(folder)).sort()) {
    sizes[name] = (await stat(join(folder, name))).size;
  }
  return sizes;
}

export async function takeBackup(request: BackupRequest): Promise<TakenBackup> {
  const name = backupNameOf(request.kind, request.now);
  const folder = join(request.backupsFolder, name);
  const partial = `${folder}${PARTIAL_SUFFIX}`;
  await mkdir(partial, { recursive: true });
  try {
    await dumpDatabase(
      request.client,
      request.database,
      join(partial, DATABASE_FILE),
    );
    const withOverrides =
      request.overridesFolder !== null &&
      (await archiveOverrides(
        request.overridesFolder,
        join(partial, OVERRIDES_FILE),
      ));
    const manifest = {
      name,
      kind: request.kind,
      createdAt: request.now.toISOString(),
      database: request.database,
      version: request.version,
      migration: await migrationLevelOf(request.client, request.database),
      ...(request.update === undefined ? {} : { update: request.update }),
      overrides: withOverrides,
      files: await filesOf(partial),
    };
    await writeFile(
      join(partial, MANIFEST_FILE),
      `${JSON.stringify(manifest, null, 2)}\n`,
    );
    await rename(partial, folder);
  } catch (error) {
    await rm(partial, { recursive: true, force: true });
    throw error;
  }
  const sizes = await filesOf(folder);
  return {
    name,
    folder,
    sizeBytes: Object.values(sizes).reduce((total, size) => total + size, 0),
    createdAt: readBackupName(name)?.createdAt ?? request.now,
  };
}

export function listBackups(backupsFolder: string): Promise<StoredBackup[]> {
  return new FolderBackupCatalog(backupsFolder)
    .list()
    .then((backups) => newestFirst(backups));
}

export async function chosenBackup(
  backupsFolder: string,
  name: string | undefined,
): Promise<StoredBackup> {
  const backups = await listBackups(backupsFolder);
  const chosen =
    name === undefined
      ? latestBackup(backups)
      : (backups.find((backup) => backup.name === name) ?? null);
  if (chosen === null) {
    throw new Error(
      name === undefined
        ? `There is no backup in ${backupsFolder}`
        : `There is no backup named ${name} in ${backupsFolder}`,
    );
  }
  return chosen;
}

export function databaseFileOf(
  backupsFolder: string,
  backup: StoredBackup,
): string {
  return join(backupsFolder, backup.name, DATABASE_FILE);
}

export function overridesFileOf(
  backupsFolder: string,
  backup: StoredBackup,
): string | null {
  const file = join(backupsFolder, backup.name, OVERRIDES_FILE);
  return existsSync(file) ? file : null;
}

export async function rotateBackups(
  backupsFolder: string,
  timeZone: string,
): Promise<string[]> {
  const removed = backupsToRemove(await listBackups(backupsFolder), timeZone);
  for (const name of removed) {
    await rm(join(backupsFolder, name), { recursive: true, force: true });
  }
  return removed;
}

export async function removeUnfinishedBackups(
  backupsFolder: string,
): Promise<string[]> {
  let entries: string[];
  try {
    entries = await readdir(backupsFolder);
  } catch {
    return [];
  }
  const unfinished = entries.filter((entry) => entry.endsWith(PARTIAL_SUFFIX));
  for (const entry of unfinished) {
    await rm(join(backupsFolder, entry), { recursive: true, force: true });
  }
  return unfinished;
}
