import {
  mkdir,
  readFile,
  rename,
  rm,
  statfs,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import {
  DEFAULT_UPDATE_PREFERENCES,
  type DiskProbe,
  type DiskSpaceRecord,
  type ReleasesTokenStore,
  type StoredReleasesToken,
  type UpdatePreferences,
  type UpdatePreferencesStore,
} from "../../application/updates/updates-ports.js";

export const TOKEN_FILE = "releases-token.json";
export const PREFERENCES_FILE = "preferences.json";

type Fields = Readonly<Record<string, unknown>>;

function fieldsOf(value: unknown): Fields {
  return typeof value === "object" && value !== null ? (value as Fields) : {};
}

function textOrNull(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function tokenOf(raw: unknown): StoredReleasesToken | null {
  const fields = fieldsOf(raw);
  const token = textOrNull(fields["token"]);
  return token === null
    ? null
    : { token, expiresOn: textOrNull(fields["expiresOn"]) };
}

export function preferencesOf(raw: unknown): UpdatePreferences {
  const fields = fieldsOf(raw);
  return {
    automatic: fields["automatic"] === true,
    skippedVersion: textOrNull(fields["skippedVersion"]),
    remindAfter: textOrNull(fields["remindAfter"]),
    registryTokenExpiresOn: textOrNull(fields["registryTokenExpiresOn"]),
    noticeSeenOperationId: textOrNull(fields["noticeSeenOperationId"]),
  };
}

function isMissing(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

async function readJson(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as unknown;
  } catch (error) {
    if (isMissing(error)) {
      return null;
    }
    throw error;
  }
}

async function writePrivately(
  folder: string,
  name: string,
  value: unknown,
): Promise<void> {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const file = join(folder, name);
  const partial = `${file}.partial`;
  await writeFile(partial, `${JSON.stringify(value, null, 2)}\n`, {
    mode: 0o600,
  });
  await rename(partial, file);
}

export class FileReleasesTokenStore implements ReleasesTokenStore {
  constructor(private readonly folder: string) {}

  async read(): Promise<StoredReleasesToken | null> {
    return tokenOf(await readJson(join(this.folder, TOKEN_FILE)));
  }

  async write(token: StoredReleasesToken): Promise<void> {
    await writePrivately(this.folder, TOKEN_FILE, token);
  }

  async remove(): Promise<void> {
    await rm(join(this.folder, TOKEN_FILE), { force: true });
  }
}

export class FileUpdatePreferencesStore implements UpdatePreferencesStore {
  constructor(private readonly folder: string) {}

  async read(): Promise<UpdatePreferences> {
    const raw = await readJson(join(this.folder, PREFERENCES_FILE));
    return raw === null ? DEFAULT_UPDATE_PREFERENCES : preferencesOf(raw);
  }

  async write(preferences: UpdatePreferences): Promise<void> {
    await writePrivately(this.folder, PREFERENCES_FILE, preferences);
  }
}

export class StatfsDiskProbe implements DiskProbe {
  async space(folder: string): Promise<DiskSpaceRecord | null> {
    try {
      const stats = await statfs(folder);
      return {
        freeBytes: Math.floor(stats.bavail * stats.bsize),
        totalBytes: Math.floor(stats.blocks * stats.bsize),
      };
    } catch {
      return null;
    }
  }
}
