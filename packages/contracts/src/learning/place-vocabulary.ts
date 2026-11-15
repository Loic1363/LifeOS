import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { bookPageSchema } from "./books.js";
import {
  coverUrlSchema,
  learningCountSchema,
  learningIdSchema,
} from "./shared.js";
import { partOfSpeechSchema } from "./vocabulary.js";

export const vocabularyEntryWordSchema = z.strictObject({
  id: learningIdSchema,
  term: z.string().min(1),
  phonetic: z.string().min(1).nullable(),
  audioUrl: z.string().min(1).nullable(),
});

export const vocabularyEntrySenseSchema = z.strictObject({
  id: learningIdSchema,
  partOfSpeech: partOfSpeechSchema,
  translation: z.string().min(1).nullable(),
  ownNote: z.string().min(1).nullable(),
});

export const vocabularyEntrySchema = z.strictObject({
  sightingId: learningIdSchema,
  day: calendarDateSchema,
  line: z.string().min(1).nullable(),
  contextNote: z.string().min(1).nullable(),
  word: vocabularyEntryWordSchema,
  sense: vocabularyEntrySenseSchema,
});

export const seriesVocabularyEpisodeSchema = z.strictObject({
  id: learningIdSchema,
  number: z.int().min(1),
  title: z.string(),
  wordCount: learningCountSchema,
  entries: z.array(vocabularyEntrySchema),
});

export const seriesVocabularySeasonSchema = z.strictObject({
  number: z.int().min(0),
  wordCount: learningCountSchema,
  episodes: z.array(seriesVocabularyEpisodeSchema),
});

export const seriesVocabularyTotalsSchema = z.strictObject({
  words: learningCountSchema,
  sightings: learningCountSchema,
  episodes: learningCountSchema,
});

export const seriesVocabularySchema = z.strictObject({
  seriesId: learningIdSchema,
  name: z.string().min(1),
  coverUrl: coverUrlSchema,
  totals: seriesVocabularyTotalsSchema,
  latestViewingSeason: z.int().min(0).nullable(),
  seasons: z.array(seriesVocabularySeasonSchema),
});

export const bookVocabularyEntrySchema = vocabularyEntrySchema.extend({
  page: bookPageSchema.nullable(),
});

export const bookVocabularyTotalsSchema = z.strictObject({
  words: learningCountSchema,
  sightings: learningCountSchema,
});

export const bookVocabularySchema = z.strictObject({
  bookId: learningIdSchema,
  title: z.string().min(1),
  authors: z.array(z.string()),
  coverUrl: coverUrlSchema,
  totals: bookVocabularyTotalsSchema,
  entries: z.array(bookVocabularyEntrySchema),
});

export type VocabularyEntryWord = z.infer<typeof vocabularyEntryWordSchema>;
export type VocabularyEntrySense = z.infer<typeof vocabularyEntrySenseSchema>;
export type VocabularyEntry = z.infer<typeof vocabularyEntrySchema>;
export type SeriesVocabularyEpisode = z.infer<
  typeof seriesVocabularyEpisodeSchema
>;
export type SeriesVocabularySeason = z.infer<
  typeof seriesVocabularySeasonSchema
>;
export type SeriesVocabularyTotals = z.infer<
  typeof seriesVocabularyTotalsSchema
>;
export type SeriesVocabulary = z.infer<typeof seriesVocabularySchema>;
export type BookVocabularyEntry = z.infer<typeof bookVocabularyEntrySchema>;
export type BookVocabularyTotals = z.infer<typeof bookVocabularyTotalsSchema>;
export type BookVocabulary = z.infer<typeof bookVocabularySchema>;
