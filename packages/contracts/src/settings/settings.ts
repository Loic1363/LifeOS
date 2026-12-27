import { z } from "zod";

export const DEFAULT_THEME_ID = "default";
export const THEME_ID_MAX_LENGTH = 40;
export const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const DEFAULT_STYLE_ID = "atlas";
export const STYLE_ID_MAX_LENGTH = THEME_ID_MAX_LENGTH;
export const STYLE_ID_PATTERN = THEME_ID_PATTERN;

export const LANGUAGES = ["en", "fr"] as const;
export const DEFAULT_LANGUAGE = "en";

const SLUG_MESSAGE = "must be lower-case words joined by hyphens";

export const themeIdSchema = z
  .string()
  .max(THEME_ID_MAX_LENGTH)
  .regex(THEME_ID_PATTERN, SLUG_MESSAGE);

export const styleIdSchema = z
  .string()
  .max(STYLE_ID_MAX_LENGTH)
  .regex(STYLE_ID_PATTERN, SLUG_MESSAGE);

export const languageSchema = z.enum(LANGUAGES);

export const settingsSchema = z.strictObject({
  themeId: themeIdSchema,
  styleId: styleIdSchema,
  language: languageSchema,
});

export const settingsInputSchema = z
  .strictObject({
    themeId: themeIdSchema.optional(),
    styleId: styleIdSchema.optional(),
    language: languageSchema.optional(),
    drinksLayout: z.unknown().optional(),
  })
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { error: "must hold a theme, a style or a language" },
  )
  .transform(({ themeId, styleId, language }) => ({
    ...(themeId === undefined ? {} : { themeId }),
    ...(styleId === undefined ? {} : { styleId }),
    ...(language === undefined ? {} : { language }),
  }));

export type ThemeId = z.infer<typeof themeIdSchema>;
export type StyleId = z.infer<typeof styleIdSchema>;
export type Language = z.infer<typeof languageSchema>;
export type SettingsInput = z.infer<typeof settingsInputSchema>;
export type SettingsResponse = z.infer<typeof settingsSchema>;
