import type { FreshStartRecord } from "./fresh-start-record.js";

export const RESET_UNDO_DAYS = 7;

const MILLISECONDS_PER_DAY = 86_400_000;

export type UndoState = "available" | "expired" | "unavailable";

export interface UndoStanding {
  readonly state: UndoState;
  readonly until: Date;
  readonly reason: string | null;
}

export interface ChosenBackup {
  readonly name: string | null;
  readonly refusal: string | null;
}

export const UNDO_EXPIRED_REASON = `A reset can be undone for ${String(RESET_UNDO_DAYS)} days. That time has passed.`;
export const UNDO_BACKUP_REPLACED_REASON =
  "The backup of this reset is no longer the most recent backup taken before a reset, so it cannot be restored from LifeOS.";
export const UNDO_BACKUP_MISSING_REASON =
  "The backup taken before this reset is no longer on the server.";

export function undoDeadline(performedAt: Date): Date {
  return new Date(
    performedAt.getTime() + RESET_UNDO_DAYS * MILLISECONDS_PER_DAY,
  );
}

export function withinUndoWindow(performedAt: Date, now: Date): boolean {
  return now.getTime() <= undoDeadline(performedAt).getTime();
}

export function undoStanding(
  reset: FreshStartRecord,
  now: Date,
  chosen: ChosenBackup | null,
  unavailableReason: string | null,
): UndoStanding {
  const until = undoDeadline(reset.performedAt);
  if (!withinUndoWindow(reset.performedAt, now)) {
    return { state: "expired", until, reason: UNDO_EXPIRED_REASON };
  }
  if (chosen === null) {
    return { state: "unavailable", until, reason: unavailableReason };
  }
  if (chosen.name === reset.backup.name && chosen.refusal === null) {
    return { state: "available", until, reason: null };
  }
  return {
    state: "unavailable",
    until,
    reason:
      chosen.refusal ??
      (chosen.name === null
        ? UNDO_BACKUP_MISSING_REASON
        : UNDO_BACKUP_REPLACED_REASON),
  };
}
