import { z } from "zod";

export const DEFAULT_THEME_ID = "default";
export const THEME_ID_MAX_LENGTH = 40;
export const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const themeIdSchema = z
  .string()
  .max(THEME_ID_MAX_LENGTH)
  .regex(THEME_ID_PATTERN, "must be lower-case words joined by hyphens");

export const settingsSchema = z.strictObject({
  themeId: themeIdSchema,
});

export type ThemeId = z.infer<typeof themeIdSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
export type SettingsResponse = z.infer<typeof settingsSchema>;
