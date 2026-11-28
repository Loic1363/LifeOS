import type {
  BackupReference,
  DiskSpace,
  FailureCode,
  Operation,
} from "@lifeos/contracts";
import type { DefinitionSlot } from "../domain/docker-commands.ts";
import type { ObservedService } from "../domain/leftovers.ts";
import type { StoredOperation } from "../domain/operation-record.ts";
import type { StackManifest } from "../domain/stack-manifest.ts";
import type { MigrationLevel, ShelvedBackup } from "../domain/update-plan.ts";

export interface DefinedService {
  readonly name: string;
  readonly image: string;
  readonly profiles: readonly string[];
}

export interface DefinitionFacts {
  readonly version: string;
  readonly manifest: StackManifest;
  readonly services: readonly DefinedService[];
}

export interface RestoreOutcome {
  readonly replacedDatabase: string | null;
}

export interface Stack {
  installedVersion(): Promise<string>;
  updaterImagePresent(version: string): Promise<boolean>;
  pullUpdaterImage(version: string): Promise<void>;
  extractDefinition(version: string): Promise<void>;
  readDefinition(slot: DefinitionSlot): Promise<DefinitionFacts>;
  pullServices(
    slot: DefinitionSlot,
    services: readonly string[],
  ): Promise<void>;
  promoteIncoming(): Promise<void>;
  putPreviousBack(): Promise<void>;
  stop(slot: DefinitionSlot, services: readonly string[]): Promise<void>;
  up(
    slot: DefinitionSlot,
    services: readonly string[],
    signal: AbortSignal,
  ): Promise<void>;
  upUpdater(slot: DefinitionSlot, updater: string): Promise<void>;
  services(slot: DefinitionSlot): Promise<ObservedService[]>;
  logs(slot: DefinitionSlot, services: readonly string[]): Promise<string>;
  migrationLevel(slot: DefinitionSlot, tools: string): Promise<MigrationLevel>;
  preUpdateBackup(
    slot: DefinitionSlot,
    tools: string,
    from: string,
    to: string,
  ): Promise<BackupReference>;
  preResetBackup(slot: DefinitionSlot, tools: string): Promise<BackupReference>;
  restoreBackup(
    slot: DefinitionSlot,
    tools: string,
    backupName: string,
  ): Promise<RestoreOutcome>;
  dropReplacedDatabase(
    slot: DefinitionSlot,
    tools: string,
    name: string,
  ): Promise<void>;
  startHandover(
    slot: DefinitionSlot,
    updater: string,
    operationId: string,
  ): Promise<void>;
}

export class StackFailure extends Error {
  readonly failure: FailureCode;
  readonly output: string;

  constructor(failure: FailureCode, message: string, output = "") {
    super(message);
    this.name = "StackFailure";
    this.failure = failure;
    this.output = output;
  }
}

export interface HandoverResult {
  readonly operationId: string;
  readonly ok: boolean;
  readonly reason: string | null;
}

export interface OperationDetailRecord {
  readonly operation: Operation;
  readonly log: string | null;
}

export interface OperationStore {
  current(): Promise<StoredOperation | null>;
  save(stored: StoredOperation): Promise<void>;
  finish(stored: StoredOperation): Promise<void>;
  history(): Promise<Operation[]>;
  find(id: string): Promise<OperationDetailRecord | null>;
  appendLog(id: string, text: string): Promise<void>;
  handoverResult(): Promise<HandoverResult | null>;
  writeHandoverResult(result: HandoverResult): Promise<void>;
  clearHandoverResult(): Promise<void>;
}

export interface BackupShelf {
  list(): Promise<ShelvedBackup[]>;
}

export interface Disk {
  dataDisk(): Promise<DiskSpace | null>;
}

export interface ApiHealth {
  version(): Promise<string | null>;
}

export interface Clock {
  now(): Date;
}

export type Sleep = (milliseconds: number) => Promise<void>;

export interface RandomHex {
  next(): string;
}

export interface UpdaterDependencies {
  readonly stack: Stack;
  readonly store: OperationStore;
  readonly backups: BackupShelf;
  readonly disk: Disk;
  readonly apiHealth: ApiHealth;
  readonly clock: Clock;
  readonly sleep: Sleep;
  readonly random: RandomHex;
  readonly updaterVersion: string;
}
