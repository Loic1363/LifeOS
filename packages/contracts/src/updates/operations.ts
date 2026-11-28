import { z } from "zod";
import { BACKUP_NAME_PATTERN } from "../about/about.js";
import { instantSchema } from "../common/calendar.js";
import { semanticVersionSchema } from "./semantic-version.js";

export const OPERATION_ID_PATTERN = /^\d{8}T\d{6}Z-[0-9a-f]{4}$/;

export const OPERATION_TRIGGERS = [
  "user",
  "automatic",
  "command-line",
] as const;

export const OPERATION_DIRECTIONS = ["update", "downgrade", "restore"] as const;

export const OPERATION_STATES = [
  "running",
  "succeeded",
  "not-applied",
  "rolled-back",
  "failed",
] as const;

export const FORWARD_STEP_KEYS = [
  "download",
  "back-up",
  "stop",
  "restore-backup",
  "install-definition",
  "start",
  "check-health",
  "drop-replaced-database",
  "update-updater",
] as const;

export const ROLLBACK_STEP_KEYS = [
  "rollback-stop",
  "rollback-restore",
  "rollback-definition",
  "rollback-start",
  "rollback-health",
  "rollback-drop-replaced-database",
] as const;

export const OPERATION_STEP_KEYS = [
  ...FORWARD_STEP_KEYS,
  ...ROLLBACK_STEP_KEYS,
] as const;

export const STEP_STATES = [
  "waiting",
  "running",
  "done",
  "failed",
  "skipped",
] as const;

export const FAILURE_CODES = [
  "pull-unauthorized",
  "pull-failed",
  "definition-invalid",
  "backup-failed",
  "restore-failed",
  "apply-failed",
  "migration-failed",
  "unhealthy",
  "health-timeout",
  "interrupted",
  "rollback-failed",
  "handover-failed",
] as const;

export const backupReferenceSchema = z.strictObject({
  name: z.string().regex(BACKUP_NAME_PATTERN),
  createdAt: instantSchema,
});

export const operationStepSchema = z.strictObject({
  key: z.enum(OPERATION_STEP_KEYS),
  state: z.enum(STEP_STATES),
  startedAt: instantSchema.nullable(),
  finishedAt: instantSchema.nullable(),
});

export const operationSchema = z.strictObject({
  id: z.string().regex(OPERATION_ID_PATTERN),
  trigger: z.enum(OPERATION_TRIGGERS),
  direction: z.enum(OPERATION_DIRECTIONS),
  fromVersion: semanticVersionSchema,
  toVersion: semanticVersionSchema,
  state: z.enum(OPERATION_STATES),
  startedAt: instantSchema,
  finishedAt: instantSchema.nullable(),
  steps: z.array(operationStepSchema),
  failure: z.enum(FAILURE_CODES).nullable(),
  reason: z.string().max(2000).nullable(),
  backup: backupReferenceSchema.nullable(),
  restored: backupReferenceSchema.nullable(),
  runningVersion: semanticVersionSchema,
  hasLog: z.boolean(),
});

export const operationDetailSchema = z.strictObject({
  operation: operationSchema,
  log: z.string().nullable(),
});

export type OperationTrigger = (typeof OPERATION_TRIGGERS)[number];
export type OperationDirection = (typeof OPERATION_DIRECTIONS)[number];
export type OperationState = (typeof OPERATION_STATES)[number];
export type OperationStepKey = (typeof OPERATION_STEP_KEYS)[number];
export type StepState = (typeof STEP_STATES)[number];
export type FailureCode = (typeof FAILURE_CODES)[number];
export type BackupReference = z.infer<typeof backupReferenceSchema>;
export type OperationStep = z.infer<typeof operationStepSchema>;
export type Operation = z.infer<typeof operationSchema>;
export type OperationDetail = z.infer<typeof operationDetailSchema>;
