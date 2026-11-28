import { z } from "zod";
import { lastBackupSchema } from "../about/about.js";
import { calendarDateSchema, instantSchema } from "../common/calendar.js";
import { freshStartResetSchema } from "../fresh-start/fresh-start.js";
import { operationSchema } from "./operations.js";
import { serviceStateSchema } from "./updater-protocol.js";
import { releasesStateSchema, UPDATER_STATUSES } from "./updates.js";

export const CHECK_STATES = ["ok", "warning", "problem", "unknown"] as const;

export const DATA_DISK_WARNING_BYTES = 10 * 1024 * 1024 * 1024;
export const SHARE_DISK_WARNING_BYTES = 5 * 1024 * 1024 * 1024;
export const SHARE_DISK_PROBLEM_BYTES = 1024 * 1024 * 1024;

export const checkStateSchema = z.enum(CHECK_STATES);

const spaceFields = {
  freeBytes: z.number().int().nonnegative().nullable(),
  totalBytes: z.number().int().nonnegative().nullable(),
};

const tokenFields = {
  expiresOn: calendarDateSchema.nullable(),
  daysLeft: z.number().int().nullable(),
};

export const systemStatusResponseSchema = z.strictObject({
  checkedAt: instantSchema,
  services: z.strictObject({
    state: checkStateSchema,
    items: z.array(serviceStateSchema),
  }),
  database: z.strictObject({ state: checkStateSchema, up: z.boolean() }),
  backup: z.strictObject({
    state: checkStateSchema,
    last: lastBackupSchema.nullable(),
    stale: z.boolean(),
  }),
  operation: z.strictObject({
    state: checkStateSchema,
    last: operationSchema.nullable(),
  }),
  dataDisk: z.strictObject({
    state: checkStateSchema,
    ...spaceFields,
    updatesRefused: z.boolean(),
  }),
  shareDisk: z.strictObject({
    state: checkStateSchema,
    configured: z.boolean(),
    ...spaceFields,
  }),
  updater: z.strictObject({
    state: checkStateSchema,
    status: z.enum(UPDATER_STATUSES),
  }),
  releases: z.strictObject({
    state: checkStateSchema,
    releasesState: releasesStateSchema,
  }),
  releasesToken: z.strictObject({
    state: checkStateSchema,
    set: z.boolean(),
    ...tokenFields,
  }),
  registryToken: z.strictObject({
    state: checkStateSchema,
    refused: z.boolean(),
    ...tokenFields,
  }),
  freshStart: z.strictObject({
    state: checkStateSchema,
    last: freshStartResetSchema.nullable(),
  }),
});

export type CheckState = (typeof CHECK_STATES)[number];
export type SystemStatusResponse = z.infer<typeof systemStatusResponseSchema>;
export type SystemStatusCheckKey = Exclude<
  keyof SystemStatusResponse,
  "checkedAt"
>;
