import type { PublishedRelease } from "../src/domain/updates/releases.js";
import {
  DEFAULT_UPDATE_PREFERENCES,
  type DiskProbe,
  type DiskSpaceRecord,
  type InstallTrigger,
  type OperationDetailRecord,
  type OperationRecord,
  type ReleasesReading,
  type ReleasesSource,
  type ReleasesTokenStore,
  ReleasesUnavailableError,
  type StoredReleasesToken,
  type UpdatePlanRecord,
  type UpdatePreferences,
  type UpdatePreferencesStore,
  type UpdaterClient,
  UpdaterRefusedError,
  type UpdaterStateRecord,
  UpdaterUnavailableError,
} from "../src/application/updates/updates-ports.js";

export const RELEASES_TOKEN = `github_pat_${"Ab1_".repeat(10)}`;

export function release(
  version: string,
  changes: Partial<PublishedRelease> = {},
): PublishedRelease {
  return {
    version,
    tag: `v${version}`,
    title: `LifeOS ${version}`,
    publishedAt: new Date("2026-11-25T10:00:00Z"),
    notes: `- Notes of ${version} ([report](docs/reports/0034-x.md))`,
    prerelease: version.includes("-"),
    sourceUrl: `https://github.com/owner/lifeos/blob/v${version}/`,
    ...changes,
  };
}

export function operation(
  changes: Partial<OperationRecord> = {},
): OperationRecord {
  return {
    id: "20261125T143000Z-0a1b",
    trigger: "user",
    direction: "update",
    fromVersion: "0.2.0",
    toVersion: "0.2.1",
    state: "succeeded",
    startedAt: "2026-11-25T14:30:00.000Z",
    finishedAt: "2026-11-25T14:34:00.000Z",
    steps: [
      {
        key: "download",
        state: "done",
        startedAt: "2026-11-25T14:30:00.000Z",
        finishedAt: "2026-11-25T14:31:00.000Z",
      },
    ],
    failure: null,
    reason: null,
    backup: {
      name: "lifeos-2026-11-25T14-31-00Z-pre-update",
      createdAt: "2026-11-25T14:31:00.000Z",
    },
    restored: null,
    runningVersion: "0.2.1",
    hasLog: false,
    ...changes,
  };
}

export class FakeUpdaterClient implements UpdaterClient {
  readonly configured: boolean;
  reachable = true;
  installedVersion = "0.2.0";
  running: OperationRecord | null = null;
  readonly operations: OperationRecord[] = [];
  readonly installs: {
    version: string;
    trigger: InstallTrigger;
    acceptedRestore: string | null;
  }[] = [];
  refusal: { code: string; message: string } | null = null;
  restore: { name: string; createdAt: string } | null = null;

  constructor(configured = true) {
    this.configured = configured;
  }

  private check(): void {
    if (!this.reachable) {
      throw new UpdaterUnavailableError("The updater does not answer.");
    }
  }

  state(): Promise<UpdaterStateRecord> {
    this.check();
    return Promise.resolve({
      installedVersion: this.installedVersion,
      updaterVersion: this.installedVersion,
      operation: this.running,
      lastOperation: this.operations[0] ?? null,
      services: [
        { service: "api", state: "running", health: "healthy", exitCode: null },
        { service: "migrate", state: "exited", health: "none", exitCode: 0 },
      ],
      dataDisk: { freeBytes: 40 * 1024 ** 3, totalBytes: 100 * 1024 ** 3 },
    });
  }

  plan(version: string): Promise<UpdatePlanRecord> {
    this.check();
    return Promise.resolve({
      version,
      installedVersion: this.installedVersion,
      direction: version < this.installedVersion ? "downgrade" : "update",
      restore: this.restore,
      refusal: null,
    });
  }

  install(
    version: string,
    trigger: InstallTrigger,
    acceptedRestore: string | null,
  ): Promise<OperationRecord> {
    this.check();
    if (this.refusal !== null) {
      throw new UpdaterRefusedError(this.refusal.code, this.refusal.message);
    }
    this.installs.push({ version, trigger, acceptedRestore });
    this.running = operation({
      toVersion: version,
      trigger,
      state: "running",
      finishedAt: null,
    });
    return Promise.resolve(this.running);
  }

  history(): Promise<readonly OperationRecord[]> {
    this.check();
    return Promise.resolve([...this.operations]);
  }

  detail(id: string): Promise<OperationDetailRecord | null> {
    this.check();
    const found = this.operations.find((candidate) => candidate.id === id);
    return Promise.resolve(
      found === undefined ? null : { operation: found, log: "the log" },
    );
  }
}

export class FakeReleasesSource implements ReleasesSource {
  readonly configured: boolean;
  releases: PublishedRelease[] = [];
  failure: ReleasesUnavailableError | null = null;
  expiresOn: string | null = "2027-11-25";
  readonly tokensSeen: string[] = [];

  constructor(configured = true) {
    this.configured = configured;
  }

  read(token: string): Promise<ReleasesReading> {
    this.tokensSeen.push(token);
    if (this.failure !== null) {
      return Promise.reject(this.failure);
    }
    return Promise.resolve({
      releases: this.releases,
      tokenExpiresOn: this.expiresOn,
    });
  }

  unreachable(): void {
    this.failure = new ReleasesUnavailableError(
      "unreachable",
      "GitHub cannot be reached: the server may have no internet access right now.",
    );
  }
}

export class MemoryTokenStore implements ReleasesTokenStore {
  stored: StoredReleasesToken | null = null;

  read(): Promise<StoredReleasesToken | null> {
    return Promise.resolve(this.stored);
  }

  write(token: StoredReleasesToken): Promise<void> {
    this.stored = token;
    return Promise.resolve();
  }

  remove(): Promise<void> {
    this.stored = null;
    return Promise.resolve();
  }
}

export class MemoryPreferences implements UpdatePreferencesStore {
  stored: UpdatePreferences = DEFAULT_UPDATE_PREFERENCES;

  read(): Promise<UpdatePreferences> {
    return Promise.resolve(this.stored);
  }

  write(preferences: UpdatePreferences): Promise<void> {
    this.stored = preferences;
    return Promise.resolve();
  }
}

export class FakeDiskProbe implements DiskProbe {
  readonly spaces = new Map<string, DiskSpaceRecord>();

  space(folder: string): Promise<DiskSpaceRecord | null> {
    return Promise.resolve(this.spaces.get(folder) ?? null);
  }
}
