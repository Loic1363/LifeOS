import type { ClientDevice } from "../../domain/files/client-device.js";
import type { PublishedRelease } from "../../domain/updates/releases.js";

export interface BackupReferenceRecord {
  readonly name: string;
  readonly createdAt: string;
}

export interface OperationStepRecord {
  readonly key: string;
  readonly state: string;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
}

export interface OperationRecord {
  readonly id: string;
  readonly trigger: string;
  readonly direction: string;
  readonly fromVersion: string;
  readonly toVersion: string;
  readonly state: string;
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly steps: readonly OperationStepRecord[];
  readonly failure: string | null;
  readonly reason: string | null;
  readonly backup: BackupReferenceRecord | null;
  readonly restored: BackupReferenceRecord | null;
  readonly runningVersion: string;
  readonly hasLog: boolean;
}

export interface OperationDetailRecord {
  readonly operation: OperationRecord;
  readonly log: string | null;
}

export interface ServiceRecord {
  readonly service: string;
  readonly state: string;
  readonly health: string;
  readonly exitCode: number | null;
}

export interface DiskSpaceRecord {
  readonly freeBytes: number;
  readonly totalBytes: number;
}

export interface UpdaterStateRecord {
  readonly installedVersion: string;
  readonly updaterVersion: string;
  readonly operation: OperationRecord | null;
  readonly lastOperation: OperationRecord | null;
  readonly services: readonly ServiceRecord[];
  readonly dataDisk: DiskSpaceRecord | null;
}

export interface UpdatePlanRecord {
  readonly version: string;
  readonly installedVersion: string;
  readonly direction: string;
  readonly restore: BackupReferenceRecord | null;
  readonly refusal: { readonly code: string; readonly message: string } | null;
}

export type InstallTrigger = "user" | "automatic";

export interface ResetUndoPlanRecord {
  readonly backup: BackupReferenceRecord | null;
  readonly refusal: { readonly code: string; readonly message: string } | null;
}

export interface UpdaterClient {
  readonly configured: boolean;
  state(): Promise<UpdaterStateRecord>;
  plan(version: string): Promise<UpdatePlanRecord>;
  install(
    version: string,
    trigger: InstallTrigger,
    acceptedRestore: string | null,
  ): Promise<OperationRecord>;
  history(): Promise<readonly OperationRecord[]>;
  detail(id: string): Promise<OperationDetailRecord | null>;
  takePreResetBackup(): Promise<BackupReferenceRecord>;
  resetUndoPlan(): Promise<ResetUndoPlanRecord>;
  undoReset(): Promise<OperationRecord>;
}

export class UpdaterUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UpdaterUnavailableError";
  }
}

export class UpdaterRefusedError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "UpdaterRefusedError";
    this.code = code;
  }
}

export interface ReleasesReading {
  readonly releases: readonly PublishedRelease[];
  readonly tokenExpiresOn: string | null;
}

export type ReleasesFailure = "unreachable" | "refused";

export class ReleasesUnavailableError extends Error {
  readonly failure: ReleasesFailure;

  constructor(failure: ReleasesFailure, message: string) {
    super(message);
    this.name = "ReleasesUnavailableError";
    this.failure = failure;
  }
}

export interface ReleasesSource {
  readonly configured: boolean;
  read(token: string): Promise<ReleasesReading>;
}

export interface StoredReleasesToken {
  readonly token: string;
  readonly expiresOn: string | null;
}

export interface ReleasesTokenStore {
  read(): Promise<StoredReleasesToken | null>;
  write(token: StoredReleasesToken): Promise<void>;
  remove(): Promise<void>;
}

export interface UpdatePreferences {
  readonly automatic: boolean;
  readonly skippedVersion: string | null;
  readonly remindAfter: string | null;
  readonly registryTokenExpiresOn: string | null;
  readonly noticeSeenOperationId: string | null;
}

export const DEFAULT_UPDATE_PREFERENCES: UpdatePreferences = {
  automatic: false,
  skippedVersion: null,
  remindAfter: null,
  registryTokenExpiresOn: null,
  noticeSeenOperationId: null,
};

export interface UpdatePreferencesStore {
  read(): Promise<UpdatePreferences>;
  write(preferences: UpdatePreferences): Promise<void>;
}

export interface PasswordCheck {
  confirm(device: ClientDevice, password: string): Promise<void>;
}

export interface DiskProbe {
  space(folder: string): Promise<DiskSpaceRecord | null>;
}

export const UPDATER_CLIENT = Symbol("UpdaterClient");
export const RELEASES_SOURCE = Symbol("ReleasesSource");
export const RELEASES_TOKEN_STORE = Symbol("ReleasesTokenStore");
export const UPDATE_PREFERENCES_STORE = Symbol("UpdatePreferencesStore");
export const PASSWORD_CHECK = Symbol("PasswordCheck");
export const DISK_PROBE = Symbol("DiskProbe");
