import type { BackupReference, Operation } from "@lifeos/contracts";
import type {
  ApiHealth,
  BackupShelf,
  DefinitionFacts,
  HandoverResult,
  OperationDetailRecord,
  OperationStore,
  RestoreOutcome,
  Stack,
  UpdaterDependencies,
} from "../src/application/ports.ts";
import { StackFailure } from "../src/application/ports.ts";
import type { DefinitionSlot } from "../src/domain/docker-commands.ts";
import type { ObservedService } from "../src/domain/leftovers.ts";
import type { StoredOperation } from "../src/domain/operation-record.ts";
import { MANIFEST_OF_VERSIONS_WITHOUT_ONE } from "../src/domain/stack-manifest.ts";
import type {
  MigrationLevel,
  ShelvedBackup,
} from "../src/domain/update-plan.ts";

export const LEVELS: Readonly<Record<string, MigrationLevel>> = {
  "0.1.0": { latest: "m17", applied: 17 },
  "0.2.0": { latest: "m17", applied: 17 },
  "0.2.1": { latest: "m18", applied: 18 },
  "0.2.2": { latest: "m18", applied: 18 },
  "0.2.3": { latest: "m19", applied: 19 },
};

type Method = keyof Stack;

interface PendingStart {
  observationsLeft: number;
  readonly apply: () => void;
}

export const MIGRATE_FAILED =
  "Starting the version failed: the service migrate did not complete successfully: exit 1";

export class FakeStack implements Stack {
  readonly calls: string[] = [];
  readonly slots: Record<DefinitionSlot, string | null> = {
    current: "0.2.0",
    previous: null,
    incoming: null,
  };
  level: MigrationLevel = LEVELS["0.2.0"] ?? { latest: null, applied: 0 };
  running: string | null = "0.2.0";
  readonly unhealthy = new Set<string>();
  readonly failingMigrate = new Set<string>();
  leftoverObservations = 0;
  readonly presentImages = new Set<string>();
  readonly failures = new Map<Method, Error>();
  readonly shelf: ShelvedBackup[] = [];
  readonly healthyUpdaters = new Set<string>([
    "0.2.0",
    "0.2.1",
    "0.2.2",
    "0.2.3",
  ]);
  updaterRunning = "0.2.0";
  preResetBackupAt = new Date("2026-11-25T13:00:00.000Z");
  private backups = 0;
  private databases = 0;
  private generation = 0;
  private migrateExitCode = 0;
  private pendingStart: PendingStart | null = null;

  private record(text: string, method: Method): void {
    this.calls.push(text);
    const failure = this.failures.get(method);
    if (failure !== undefined) {
      throw failure;
    }
  }

  private slotVersion(slot: DefinitionSlot): string {
    const version = this.slots[slot];
    if (version === null) {
      throw new Error(`no definition in ${slot}`);
    }
    return version;
  }

  installedVersion(): Promise<string> {
    return Promise.resolve(this.slotVersion("current"));
  }

  updaterImagePresent(version: string): Promise<boolean> {
    return Promise.resolve(this.presentImages.has(version));
  }

  pullUpdaterImage(version: string): Promise<void> {
    this.record(`pull updater ${version}`, "pullUpdaterImage");
    this.presentImages.add(version);
    return Promise.resolve();
  }

  extractDefinition(version: string): Promise<void> {
    this.record(`extract ${version}`, "extractDefinition");
    this.slots.incoming = version;
    return Promise.resolve();
  }

  readDefinition(slot: DefinitionSlot): Promise<DefinitionFacts> {
    const version = this.slotVersion(slot);
    return Promise.resolve({
      version,
      manifest: MANIFEST_OF_VERSIONS_WITHOUT_ONE,
      services: [
        "postgres",
        "migrate",
        "api",
        "proxy",
        "backup",
        "updater",
        "tools",
      ].map((name) => ({
        name,
        image: `registry/lifeos-${name}:${version}`,
        profiles: name === "tools" ? ["tools"] : [],
      })),
    });
  }

  pullServices(
    slot: DefinitionSlot,
    services: readonly string[],
  ): Promise<void> {
    this.record(`pull ${slot} ${services.join(",")}`, "pullServices");
    return Promise.resolve();
  }

  promoteIncoming(): Promise<void> {
    this.record("promote", "promoteIncoming");
    this.slots.previous = this.slots.current;
    this.slots.current = this.slots.incoming;
    this.slots.incoming = null;
    return Promise.resolve();
  }

  putPreviousBack(): Promise<void> {
    this.record("put previous back", "putPreviousBack");
    this.slots.incoming = this.slots.current;
    this.slots.current = this.slots.previous;
    this.slots.previous = null;
    return Promise.resolve();
  }

  stop(slot: DefinitionSlot, services: readonly string[]): Promise<void> {
    this.record(`stop ${slot} ${services.join(",")}`, "stop");
    this.running = null;
    return Promise.resolve();
  }

  up(
    slot: DefinitionSlot,
    services: readonly string[],
    signal: AbortSignal,
  ): Promise<void> {
    this.record(`up ${slot} ${services.join(",")}`, "up");
    const version = this.slotVersion(slot);
    return new Promise((resolve, reject) => {
      const apply = (): void => {
        this.pendingStart = null;
        this.generation += 1;
        this.migrateExitCode = this.failingMigrate.has(version) ? 1 : 0;
        const target = LEVELS[version];
        if (
          this.migrateExitCode === 0 &&
          target !== undefined &&
          target.applied > this.level.applied
        ) {
          this.level = target;
        }
        this.running = version;
        if (this.migrateExitCode !== 0) {
          reject(new StackFailure("apply-failed", MIGRATE_FAILED));
        } else if (!this.unhealthy.has(version)) {
          resolve();
        }
      };
      signal.addEventListener("abort", () => {
        this.pendingStart = null;
        resolve();
      });
      if (this.leftoverObservations === 0) {
        apply();
      } else {
        this.pendingStart = {
          observationsLeft: this.leftoverObservations,
          apply,
        };
      }
    });
  }

  answeringVersion(): string | null {
    return this.running !== null &&
      !this.unhealthy.has(this.running) &&
      this.migrateExitCode === 0
      ? this.running
      : null;
  }

  private observed(
    service: string,
    state: string,
    health: ObservedService["health"],
    exitCode: number | null = null,
  ): ObservedService {
    return {
      containerId: `${service}-${String(this.generation)}`,
      service,
      state,
      health,
      exitCode,
    };
  }

  private containersNow(): ObservedService[] {
    const healthy = this.answeringVersion() !== null;
    const notStarted = this.migrateExitCode !== 0;
    return [
      this.observed("migrate", "exited", "none", this.migrateExitCode),
      healthy
        ? this.observed("api", "running", "healthy")
        : this.observed("api", notStarted ? "created" : "restarting", "none"),
      notStarted
        ? this.observed("proxy", "created", "none")
        : this.observed("proxy", "running", healthy ? "healthy" : "starting"),
      {
        containerId: "updater-0",
        service: "updater",
        state: "running",
        health: this.healthyUpdaters.has(this.updaterRunning)
          ? "healthy"
          : "unhealthy",
        exitCode: null,
      },
    ];
  }

  upUpdater(slot: DefinitionSlot, updater: string): Promise<void> {
    this.record(`up updater ${slot} ${updater}`, "upUpdater");
    this.updaterRunning = this.slotVersion(slot);
    return Promise.resolve();
  }

  services(): Promise<ObservedService[]> {
    const seen = this.containersNow();
    const pending = this.pendingStart;
    if (pending !== null) {
      pending.observationsLeft -= 1;
      if (pending.observationsLeft <= 0) {
        pending.apply();
      }
    }
    return Promise.resolve(seen);
  }

  logs(): Promise<string> {
    return Promise.resolve("api  | Error: the API stopped");
  }

  migrationLevel(slot: DefinitionSlot): Promise<MigrationLevel> {
    this.record(`level ${slot}`, "migrationLevel");
    return Promise.resolve(this.level);
  }

  preUpdateBackup(
    slot: DefinitionSlot,
    _tools: string,
    from: string,
    to: string,
  ): Promise<BackupReference> {
    this.record(`backup ${slot} ${from}>${to}`, "preUpdateBackup");
    this.backups += 1;
    const createdAt = new Date(
      Date.UTC(2026, 10, 25, 14, this.backups),
    ).toISOString();
    const name = `lifeos-${createdAt.slice(0, 19).replaceAll(":", "-")}Z-pre-update`;
    this.shelf.push({
      name,
      createdAt: new Date(createdAt),
      kind: "pre-update",
      update: { from, to },
      migration: this.level,
    });
    return Promise.resolve({ name, createdAt });
  }

  preResetBackup(slot: DefinitionSlot): Promise<BackupReference> {
    this.record(`backup before reset ${slot}`, "preResetBackup");
    const createdAt = this.preResetBackupAt.toISOString();
    const name = `lifeos-${createdAt.slice(0, 19).replaceAll(":", "-")}Z-pre-reset`;
    this.shelf.push({
      name,
      createdAt: new Date(createdAt),
      kind: "pre-reset",
      update: null,
      migration: this.level,
    });
    return Promise.resolve({ name, createdAt });
  }

  restoreBackup(
    slot: DefinitionSlot,
    _tools: string,
    backupName: string,
  ): Promise<RestoreOutcome> {
    this.record(`restore ${slot} ${backupName}`, "restoreBackup");
    const backup = this.shelf.find(
      (candidate) => candidate.name === backupName,
    );
    if (backup?.migration == null) {
      throw new StackFailure("restore-failed", `no backup ${backupName}`);
    }
    this.level = backup.migration;
    this.databases += 1;
    return Promise.resolve({
      replacedDatabase: `lifeos_before_2026112514${String(this.databases).padStart(4, "0")}`,
    });
  }

  dropReplacedDatabase(
    slot: DefinitionSlot,
    _tools: string,
    name: string,
  ): Promise<void> {
    this.record(`drop ${slot} ${name}`, "dropReplacedDatabase");
    return Promise.resolve();
  }

  startHandover(
    slot: DefinitionSlot,
    updater: string,
    operationId: string,
  ): Promise<void> {
    this.record(`handover ${slot} ${updater} ${operationId}`, "startHandover");
    return Promise.resolve();
  }
}

export class MemoryStore implements OperationStore {
  stored: StoredOperation | null = null;
  readonly finished: Operation[] = [];
  readonly logs = new Map<string, string>();
  handover: HandoverResult | null = null;
  readonly saves: StoredOperation[] = [];

  current(): Promise<StoredOperation | null> {
    return Promise.resolve(this.stored);
  }

  save(stored: StoredOperation): Promise<void> {
    this.stored = stored;
    this.saves.push(stored);
    return Promise.resolve();
  }

  finish(stored: StoredOperation): Promise<void> {
    this.stored = null;
    const earlier = this.finished.findIndex(
      (operation) => operation.id === stored.operation.id,
    );
    if (earlier !== -1) {
      this.finished.splice(earlier, 1);
    }
    this.finished.unshift(stored.operation);
    return Promise.resolve();
  }

  history(): Promise<Operation[]> {
    return Promise.resolve([...this.finished]);
  }

  find(id: string): Promise<OperationDetailRecord | null> {
    const operation = this.finished.find((candidate) => candidate.id === id);
    return Promise.resolve(
      operation === undefined
        ? null
        : { operation, log: this.logs.get(id) ?? null },
    );
  }

  appendLog(id: string, text: string): Promise<void> {
    this.logs.set(id, `${this.logs.get(id) ?? ""}${text}\n`);
    return Promise.resolve();
  }

  handoverResult(): Promise<HandoverResult | null> {
    return Promise.resolve(this.handover);
  }

  writeHandoverResult(result: HandoverResult): Promise<void> {
    this.handover = result;
    return Promise.resolve();
  }

  clearHandoverResult(): Promise<void> {
    this.handover = null;
    return Promise.resolve();
  }
}

export class TickingClock {
  private instant: number;

  constructor(start = "2026-11-25T14:00:00Z") {
    this.instant = new Date(start).getTime();
  }

  now(): Date {
    return new Date(this.instant);
  }

  advance(milliseconds: number): void {
    this.instant += milliseconds;
  }
}

export interface Fixture {
  readonly stack: FakeStack;
  readonly store: MemoryStore;
  readonly clock: TickingClock;
  readonly dependencies: UpdaterDependencies;
  freeBytes: number | null;
}

export function fixture(updaterVersion = "0.2.0"): Fixture {
  const stack = new FakeStack();
  const store = new MemoryStore();
  const clock = new TickingClock();
  const state = { freeBytes: (50 * 1024 ** 3) as number | null };
  const backups: BackupShelf = {
    list: () => Promise.resolve([...stack.shelf]),
  };
  const apiHealth: ApiHealth = {
    version: () => Promise.resolve(stack.answeringVersion()),
  };
  const dependencies: UpdaterDependencies = {
    stack,
    store,
    backups,
    disk: {
      dataDisk: () =>
        Promise.resolve(
          state.freeBytes === null
            ? null
            : { freeBytes: state.freeBytes, totalBytes: 100 * 1024 ** 3 },
        ),
    },
    apiHealth,
    clock,
    sleep: (milliseconds) => {
      clock.advance(milliseconds);
      if (
        store.stored?.progress.handoverStarted === true &&
        store.handover === null
      ) {
        store.handover = {
          operationId: store.stored.operation.id,
          ok: stack.healthyUpdaters.has(store.stored.operation.toVersion),
          reason: stack.healthyUpdaters.has(store.stored.operation.toVersion)
            ? null
            : "The updater was not healthy within 3 minutes (running).",
        };
      }
      return Promise.resolve();
    },
    random: { next: () => "0a1b" },
    updaterVersion,
  };
  return {
    stack,
    store,
    clock,
    dependencies,
    get freeBytes() {
      return state.freeBytes;
    },
    set freeBytes(value) {
      state.freeBytes = value;
    },
  };
}
