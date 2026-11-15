import { z } from "zod";

export const LEARNING_STATUSES = [
  "want",
  "in_progress",
  "finished",
  "dropped",
] as const;
export const LEARNING_LANGUAGES = ["english", "french"] as const;
export const SUBTITLE_CHOICES = ["english", "french", "none"] as const;

export const CATALOG_SEARCH_MIN_LENGTH = 2;
export const CATALOG_SEARCH_MAX_LENGTH = 80;
export const LEARNING_TITLE_MAX_LENGTH = 200;

export const learningStatusSchema = z.enum(LEARNING_STATUSES);
export const learningLanguageSchema = z.enum(LEARNING_LANGUAGES);
export const subtitleChoiceSchema = z.enum(SUBTITLE_CHOICES);

export const learningIdSchema = z.int().min(1);
export const learningCountSchema = z.int().min(0);

export const catalogSearchTextSchema = z
  .string()
  .trim()
  .min(CATALOG_SEARCH_MIN_LENGTH)
  .max(CATALOG_SEARCH_MAX_LENGTH);

export const coverUrlSchema = z.string().min(1).nullable();

export const placeWordSchema = z.strictObject({
  wordId: learningIdSchema,
  term: z.string().min(1),
  meaning: z.string().min(1).nullable(),
});

export const viewingLanguagesSchema = z.strictObject({
  audioLanguage: learningLanguageSchema,
  subtitles: subtitleChoiceSchema,
});

export const FIRST_VIEWING_LANGUAGES: z.infer<typeof viewingLanguagesSchema> = {
  audioLanguage: "english",
  subtitles: "english",
};

export type LearningStatus = z.infer<typeof learningStatusSchema>;
export type LearningLanguage = z.infer<typeof learningLanguageSchema>;
export type SubtitleChoice = z.infer<typeof subtitleChoiceSchema>;
export type ViewingLanguages = z.infer<typeof viewingLanguagesSchema>;
export type PlaceWord = z.infer<typeof placeWordSchema>;
