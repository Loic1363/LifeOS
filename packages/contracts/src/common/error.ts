import { z } from "zod";

export const API_ERROR_CODES = [
  "validation_failed",
  "not_found",
  "conflict",
  "catalog_unavailable",
  "dictionary_unavailable",
  "files_locked",
  "wrong_password",
  "too_many_attempts",
  "local_only",
  "files_not_set_up",
  "files_unreachable",
  "too_large",
  "no_space",
  "password_not_set",
  "update_in_progress",
  "updater_unavailable",
  "update_refused",
  "releases_unavailable",
  "reset_refused",
  "internal_error",
] as const;

export const apiErrorCodeSchema = z.enum(API_ERROR_CODES);

export const apiErrorIssueSchema = z.strictObject({
  path: z.string(),
  message: z.string(),
});

export const apiErrorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: apiErrorCodeSchema,
    message: z.string(),
    issues: z.array(apiErrorIssueSchema),
  }),
});

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;
export type ApiErrorIssue = z.infer<typeof apiErrorIssueSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export type { ZodType } from "zod";
