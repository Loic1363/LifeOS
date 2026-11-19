import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

export const DISPLAY_NAME_MAX_LENGTH = 40;
export const HEIGHT_CM_MIN = 50;
export const HEIGHT_CM_MAX = 260;
export const BIRTH_DATE_EARLIEST = "1900-01-01";
export const PROFILE_PHOTO_SIDE_PX = 512;
export const PROFILE_PHOTO_MAX_BYTES = 2_000_000;
export const PROFILE_PHOTO_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const displayNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(DISPLAY_NAME_MAX_LENGTH);

export const heightCmSchema = z.int().min(HEIGHT_CM_MIN).max(HEIGHT_CM_MAX);

export const profileInputSchema = z.strictObject({
  displayName: displayNameSchema,
  birthDate: calendarDateSchema.nullable(),
  heightCm: heightCmSchema.nullable(),
});

export const profileResponseSchema = z.strictObject({
  displayName: displayNameSchema,
  birthDate: calendarDateSchema.nullable(),
  heightCm: heightCmSchema.nullable(),
  age: z.int().min(0).nullable(),
  photoUrl: z.string().min(1).nullable(),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;
export type ProfileResponse = z.infer<typeof profileResponseSchema>;
