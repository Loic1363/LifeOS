import {
  MINIMUM_FREE_BYTES_FOR_UPDATE,
  type BackupReference,
  type FailureCode,
  type PlanRefusal,
  type UpdatePlan,
  compareVersionTexts,
  hasUpdater,
} from "@lifeos/contracts";

const MIGRATION_FAILED: FailureCode = "migration-failed";

export interface MigrationLevel {
  readonly latest: string | null;
  readonly applied: number;
}

export interface ShelvedBackup {
  readonly name: string;
  readonly createdAt: Date;
  readonly kind: string;
  readonly update: { readonly from: string; readonly to: string } | null;
  readonly migration: MigrationLevel | null;
}

export interface PlanInput {
  readonly installedVersion: string;
  readonly version: string;
  readonly busy: boolean;
  readonly freeBytes: number | null;
  readonly backups: readonly ShelvedBackup[];
  readonly currentLevel: MigrationLevel | null;
}

const GIGABYTE = 1024 * 1024 * 1024;

export function sameLevel(
  left: MigrationLevel,
  right: MigrationLevel,
): boolean {
  return left.latest === right.latest && left.applied === right.applied;
}

export function referenceOf(backup: ShelvedBackup): BackupReference {
  return { name: backup.name, createdAt: backup.createdAt.toISOString() };
}

export function backupTakenWhenLeaving(
  version: string,
  backups: readonly ShelvedBackup[],
): ShelvedBackup | null {
  return (
    [...backups]
      .filter(
        (backup) =>
          backup.kind === "pre-update" &&
          backup.update?.from === version &&
          backup.migration !== null,
      )
      .sort(
        (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
      )[0] ?? null
  );
}

function spaceText(bytes: number): string {
  return `${(bytes / GIGABYTE).toFixed(1)} GB`;
}

function refusalOf(input: PlanInput): PlanRefusal | null {
  if (input.busy) {
    return {
      code: "busy",
      message: "Another update or rollback is in progress. Wait for it to end.",
    };
  }
  if (input.version === input.installedVersion) {
    return {
      code: "already-installed",
      message: `Version ${input.version} is the one installed.`,
    };
  }
  if (!hasUpdater(input.version)) {
    return {
      code: "no-updater",
      message: `Version ${input.version} has no updater, so it cannot be installed from LifeOS. The runbook describes how to install it from the command line.`,
    };
  }
  if (input.freeBytes === null) {
    return {
      code: "low-space",
      message:
        "The free space of the LifeOS disk could not be read, so nothing is installed.",
    };
  }
  if (input.freeBytes < MINIMUM_FREE_BYTES_FOR_UPDATE) {
    return {
      code: "low-space",
      message: `Only ${spaceText(input.freeBytes)} are free on the LifeOS disk; an update needs ${spaceText(MINIMUM_FREE_BYTES_FOR_UPDATE)}.`,
    };
  }
  return null;
}

export function planUpdate(input: PlanInput): UpdatePlan {
  const direction =
    compareVersionTexts(input.version, input.installedVersion) > 0
      ? "update"
      : "downgrade";
  const base = {
    version: input.version,
    installedVersion: input.installedVersion,
    direction,
  } as const;
  const refusal = refusalOf(input);
  if (refusal !== null || direction === "update") {
    return { ...base, restore: null, refusal };
  }
  const backup = backupTakenWhenLeaving(input.version, input.backups);
  if (backup?.migration == null || input.currentLevel === null) {
    return {
      ...base,
      restore: null,
      refusal: {
        code: "no-backup",
        message: `No backup taken when LifeOS left version ${input.version} is kept, so going back could run ${input.version} on a database it does not know.`,
      },
    };
  }
  return {
    ...base,
    restore: sameLevel(backup.migration, input.currentLevel)
      ? null
      : referenceOf(backup),
    refusal: null,
  };
}

export function rollbackNeedsRestore(
  levelBefore: MigrationLevel,
  levelNow: MigrationLevel | null,
  failure: FailureCode | null = null,
): boolean {
  return (
    failure === MIGRATION_FAILED ||
    levelNow === null ||
    !sameLevel(levelBefore, levelNow)
  );
}
