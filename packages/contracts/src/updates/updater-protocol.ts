import { z } from "zod";
import {
  backupReferenceSchema,
  operationSchema,
  OPERATION_ID_PATTERN,
} from "./operations.js";
import { semanticVersionSchema } from "./semantic-version.js";

export const UPDATER_SECRET_HEADER = "authorization";

export const SERVICE_HEALTHS = [
  "healthy",
  "unhealthy",
  "starting",
  "none",
] as const;

export const PLAN_REFUSALS = [
  "already-installed",
  "no-updater",
  "low-space",
  "busy",
  "no-backup",
] as const;

export const RESET_UNDO_REFUSALS = [
  "busy",
  "no-backup",
  "too-old",
  "newer-database",
] as const;

export const MINIMUM_FREE_BYTES_FOR_UPDATE = 3 * 1024 * 1024 * 1024;
export const PRE_RESET_BACKUP_RESTORABLE_DAYS = 7;

export const serviceStateSchema = z.strictObject({
  service: z.string().min(1).max(64),
  state: z.string().min(1).max(32),
  health: z.enum(SERVICE_HEALTHS),
  exitCode: z.number().int().nullable(),
});

export const diskSpaceSchema = z.strictObject({
  freeBytes: z.number().int().nonnegative(),
  totalBytes: z.number().int().nonnegative(),
});

export const updaterStateSchema = z.strictObject({
  installedVersion: semanticVersionSchema,
  updaterVersion: semanticVersionSchema,
  operation: operationSchema.nullable(),
  lastOperation: operationSchema.nullable(),
  services: z.array(serviceStateSchema),
  dataDisk: diskSpaceSchema.nullable(),
});

export const planRefusalSchema = z.strictObject({
  code: z.enum(PLAN_REFUSALS),
  message: z.string().min(1).max(500),
});

export const updatePlanSchema = z.strictObject({
  version: semanticVersionSchema,
  installedVersion: semanticVersionSchema,
  direction: z.enum(["update", "downgrade"]),
  restore: backupReferenceSchema.nullable(),
  refusal: planRefusalSchema.nullable(),
});

export const installRequestSchema = z.strictObject({
  version: semanticVersionSchema,
  trigger: z.enum(["user", "automatic"]),
  acceptedRestore: z.string().max(128).nullable(),
});

export const noParametersSchema = z.strictObject({});

export const preResetBackupSchema = z.strictObject({
  backup: backupReferenceSchema,
});

export const resetUndoRefusalSchema = z.strictObject({
  code: z.enum(RESET_UNDO_REFUSALS),
  message: z.string().min(1).max(500),
});

export const resetUndoPlanSchema = z.strictObject({
  backup: backupReferenceSchema.nullable(),
  refusal: resetUndoRefusalSchema.nullable(),
});

export const operationHistorySchema = z.strictObject({
  operations: z.array(operationSchema),
});

export const operationIdSchema = z.string().regex(OPERATION_ID_PATTERN);

export type ServiceHealth = (typeof SERVICE_HEALTHS)[number];
export type PlanRefusalCode = (typeof PLAN_REFUSALS)[number];
export type ServiceState = z.infer<typeof serviceStateSchema>;
export type DiskSpace = z.infer<typeof diskSpaceSchema>;
export type UpdaterState = z.infer<typeof updaterStateSchema>;
export type PlanRefusal = z.infer<typeof planRefusalSchema>;
export type UpdatePlan = z.infer<typeof updatePlanSchema>;
export type InstallRequest = z.infer<typeof installRequestSchema>;
export type OperationHistory = z.infer<typeof operationHistorySchema>;
export type ResetUndoRefusalCode = (typeof RESET_UNDO_REFUSALS)[number];
export type PreResetBackup = z.infer<typeof preResetBackupSchema>;
export type ResetUndoRefusal = z.infer<typeof resetUndoRefusalSchema>;
export type ResetUndoPlan = z.infer<typeof resetUndoPlanSchema>;
