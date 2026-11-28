import { z } from "zod";
import { calendarDateSchema, instantSchema } from "../common/calendar.js";

export const BACKUP_KINDS = [
  "daily",
  "manual",
  "pre-migration",
  "pre-update",
  "pre-reset",
] as const;
export const BACKUP_STALE_AFTER_HOURS = 36;
export const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;
export const BACKUP_NAME_PATTERN =
  /^lifeos-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-(daily|manual|pre-migration|pre-update|pre-reset)$/;

export const backupKindSchema = z.enum(BACKUP_KINDS);

export const lastBackupSchema = z.strictObject({
  name: z.string().min(1),
  kind: backupKindSchema,
  createdAt: instantSchema,
  sizeBytes: z.number().int().nonnegative(),
});

export const migrationLevelSchema = z.strictObject({
  latest: z.string().min(1).nullable(),
  applied: z.number().int().nonnegative(),
});

export const aboutResponseSchema = z.strictObject({
  version: z.string().min(1),
  releaseDate: calendarDateSchema.nullable(),
  commit: z.string().regex(COMMIT_PATTERN).nullable(),
  migration: migrationLevelSchema,
  timeZone: z.string().min(1),
  lastBackup: lastBackupSchema.nullable(),
  backupStale: z.boolean(),
});

export type BackupKind = z.infer<typeof backupKindSchema>;
export type LastBackup = z.infer<typeof lastBackupSchema>;
export type MigrationLevel = z.infer<typeof migrationLevelSchema>;
export type AboutResponse = z.infer<typeof aboutResponseSchema>;
