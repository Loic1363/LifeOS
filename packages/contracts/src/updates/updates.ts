import { z } from "zod";
import { calendarDateSchema, instantSchema } from "../common/calendar.js";
import { FILES_PASSWORD_MAX_LENGTH } from "../files/files.js";
import { operationSchema } from "./operations.js";
import { semanticVersionSchema } from "./semantic-version.js";
import { updatePlanSchema } from "./updater-protocol.js";

export const RELEASES_TOKEN_PATTERN = /^github_pat_[A-Za-z0-9_]{20,250}$/;
export const RELEASE_NOTES_MAX_LENGTH = 50_000;
export const RELEASE_TITLE_MAX_LENGTH = 200;
export const RELEASES_CHECK_INTERVAL_HOURS = 6;
export const TOKEN_EXPIRY_WARNING_DAYS = 30;

export const RELEASE_RELATIONS = ["newer", "installed", "older"] as const;
export const RELEASE_REFUSALS = ["installed", "no-updater"] as const;
export const RELEASES_STATUSES = [
  "readable",
  "no-token",
  "not-configured",
  "unreachable",
  "refused",
] as const;
export const UPDATER_STATUSES = [
  "reachable",
  "unreachable",
  "not-configured",
] as const;

export const releaseSchema = z.strictObject({
  version: semanticVersionSchema,
  tag: z.string().min(1).max(80),
  title: z.string().max(RELEASE_TITLE_MAX_LENGTH),
  publishedAt: instantSchema,
  notes: z.string().max(RELEASE_NOTES_MAX_LENGTH),
  prerelease: z.boolean(),
  sourceUrl: z.url({ protocol: /^https$/ }),
  relation: z.enum(RELEASE_RELATIONS),
  refusal: z.enum(RELEASE_REFUSALS).nullable(),
});

export const releasesStateSchema = z.strictObject({
  status: z.enum(RELEASES_STATUSES),
  detail: z.string().max(500).nullable(),
  checkedAt: instantSchema.nullable(),
});

export const tokenStateSchema = z.strictObject({
  set: z.boolean(),
  expiresOn: calendarDateSchema.nullable(),
});

export const updatesResponseSchema = z.strictObject({
  installedVersion: semanticVersionSchema,
  updaterStatus: z.enum(UPDATER_STATUSES),
  releases: z.array(releaseSchema),
  releasesState: releasesStateSchema,
  automatic: z.boolean(),
  offer: semanticVersionSchema.nullable(),
  releasesToken: tokenStateSchema,
  registryTokenExpiresOn: calendarDateSchema.nullable(),
  operation: operationSchema.nullable(),
  lastOperation: operationSchema.nullable(),
  notice: operationSchema.nullable(),
});

export const updatesPasswordSchema = z
  .string()
  .min(1)
  .max(FILES_PASSWORD_MAX_LENGTH);

export const installInputSchema = z.strictObject({
  version: semanticVersionSchema,
  password: updatesPasswordSchema,
  acceptedRestore: z.string().max(128).nullable(),
});

export const updatePreferencesInputSchema = z.strictObject({
  automatic: z.boolean(),
  password: updatesPasswordSchema,
});

export const releasesTokenInputSchema = z.strictObject({
  token: z.string().regex(RELEASES_TOKEN_PATTERN),
  password: updatesPasswordSchema,
});

export const passwordOnlyInputSchema = z.strictObject({
  password: updatesPasswordSchema,
});

export const registryTokenExpiryInputSchema = z.strictObject({
  expiresOn: calendarDateSchema.nullable(),
  password: updatesPasswordSchema,
});

export const skipVersionInputSchema = z.strictObject({
  version: semanticVersionSchema,
});

export const noticeSeenInputSchema = z.strictObject({
  operationId: z.string().max(40),
});

export const versionPathSchema = z.strictObject({
  version: semanticVersionSchema,
});

export const planResponseSchema = updatePlanSchema;

export const operationProgressSchema = z.strictObject({
  operation: operationSchema.nullable(),
  lastOperation: operationSchema.nullable(),
});

export type ReleaseRelation = (typeof RELEASE_RELATIONS)[number];
export type ReleaseRefusal = (typeof RELEASE_REFUSALS)[number];
export type ReleasesStatus = (typeof RELEASES_STATUSES)[number];
export type UpdaterStatus = (typeof UPDATER_STATUSES)[number];
export type Release = z.infer<typeof releaseSchema>;
export type ReleasesState = z.infer<typeof releasesStateSchema>;
export type TokenState = z.infer<typeof tokenStateSchema>;
export type UpdatesResponse = z.infer<typeof updatesResponseSchema>;
export type InstallInput = z.infer<typeof installInputSchema>;
export type UpdatePreferencesInput = z.infer<
  typeof updatePreferencesInputSchema
>;
export type ReleasesTokenInput = z.infer<typeof releasesTokenInputSchema>;
export type PasswordOnlyInput = z.infer<typeof passwordOnlyInputSchema>;
export type RegistryTokenExpiryInput = z.infer<
  typeof registryTokenExpiryInputSchema
>;
export type SkipVersionInput = z.infer<typeof skipVersionInputSchema>;
export type NoticeSeenInput = z.infer<typeof noticeSeenInputSchema>;
export type VersionPath = z.infer<typeof versionPathSchema>;
export type PlanResponse = z.infer<typeof planResponseSchema>;
export type OperationProgress = z.infer<typeof operationProgressSchema>;
