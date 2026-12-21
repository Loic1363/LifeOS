import { z } from "zod";

export const DEFAULT_THEME_ID = "default";
export const THEME_ID_MAX_LENGTH = 40;
export const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const DEFAULT_STYLE_ID = "atlas";
export const STYLE_ID_MAX_LENGTH = THEME_ID_MAX_LENGTH;
export const STYLE_ID_PATTERN = THEME_ID_PATTERN;

export const LANGUAGES = ["en", "fr"] as const;
export const DEFAULT_LANGUAGE = "en";

export const DRINKS_LAYOUTS = ["tabs", "sidebar"] as const;
export const DEFAULT_DRINKS_LAYOUT = "tabs";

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

export const drinksLayoutSchema = z.enum(DRINKS_LAYOUTS);

export const settingsSchema = z.strictObject({
  themeId: themeIdSchema,
  styleId: styleIdSchema,
  language: languageSchema,
  drinksLayout: drinksLayoutSchema,
});

export const settingsInputSchema = z
  .strictObject({
    themeId: themeIdSchema.optional(),
    styleId: styleIdSchema.optional(),
    language: languageSchema.optional(),
    drinksLayout: drinksLayoutSchema.optional(),
  })
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { error: "must hold a theme, a style, a language or a layout of Drinks" },
  );

export type ThemeId = z.infer<typeof themeIdSchema>;
export type StyleId = z.infer<typeof styleIdSchema>;
export type Language = z.infer<typeof languageSchema>;
export type DrinksLayout = z.infer<typeof drinksLayoutSchema>;
export type SettingsInput = z.infer<typeof settingsInputSchema>;
export type SettingsResponse = z.infer<typeof settingsSchema>;
