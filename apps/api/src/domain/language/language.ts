export const LANGUAGES = ["en", "fr"] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "en";

export function languageNamed(text: string): Language | null {
  return LANGUAGES.find((language) => language === text) ?? null;
}
