import {
  PRE_RESET_BACKUP_RESTORABLE_DAYS,
  type ResetUndoPlan,
  type ResetUndoRefusal,
} from "@lifeos/contracts";
import {
  type MigrationLevel,
  type ShelvedBackup,
  referenceOf,
} from "./update-plan.ts";

export const PRE_RESET_KIND = "pre-reset";

const MILLISECONDS_PER_DAY = 86_400_000;

export interface ResetUndoInput {
  readonly busy: boolean;
  readonly backups: readonly ShelvedBackup[];
  readonly currentLevel: MigrationLevel | null;
  readonly now: Date;
}

export function newestPreResetBackup(
  backups: readonly ShelvedBackup[],
): ShelvedBackup | null {
  return (
    backups
      .filter((backup) => backup.kind === PRE_RESET_KIND)
      .sort(
        (left, right) =>
          right.createdAt.getTime() - left.createdAt.getTime() ||
          right.name.localeCompare(left.name),
      )[0] ?? null
  );
}

function isTooOld(backup: ShelvedBackup, now: Date): boolean {
  return (
    now.getTime() - backup.createdAt.getTime() >
    PRE_RESET_BACKUP_RESTORABLE_DAYS * MILLISECONDS_PER_DAY
  );
}

function refusalOf(
  input: ResetUndoInput,
  backup: ShelvedBackup | null,
): ResetUndoRefusal | null {
  if (input.busy) {
    return {
      code: "busy",
      message: "Another update or rollback is in progress. Wait for it to end.",
    };
  }
  if (backup === null) {
    return {
      code: "no-backup",
      message: "No backup taken before a reset is kept on the server.",
    };
  }
  if (isTooOld(backup, input.now)) {
    return {
      code: "too-old",
      message: `The backup taken before the reset is older than ${String(PRE_RESET_BACKUP_RESTORABLE_DAYS)} days, so it is no longer restored from LifeOS.`,
    };
  }
  if (input.currentLevel === null || backup.migration === null) {
    return {
      code: "newer-database",
      message:
        "The migration level of the database or of the backup could not be read, so nothing is restored.",
    };
  }
  if (backup.migration.applied > input.currentLevel.applied) {
    return {
      code: "newer-database",
      message:
        "The backup taken before the reset comes from a newer version of LifeOS than the one installed, which cannot read it.",
    };
  }
  return null;
}

export function planResetUndo(input: ResetUndoInput): ResetUndoPlan {
  const backup = newestPreResetBackup(input.backups);
  return {
    backup: backup === null ? null : referenceOf(backup),
    refusal: refusalOf(input, backup),
  };
}
