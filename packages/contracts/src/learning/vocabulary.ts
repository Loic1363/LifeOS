import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { LEARNING_ID_TEXT_PATTERN, bookPageSchema } from "./books.js";
import { learningCountSchema, learningIdSchema } from "./shared.js";

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "determiner",
  "interjection",
  "phrase",
  "other",
] as const;
export const SENSE_SOURCES = ["dictionary", "own"] as const;
export const TRANSLATION_ORIGINS = ["dictionary", "machine"] as const;
export const TRANSLATION_OUTCOMES = [
  "complete",
  "allowance_used_up",
  "unavailable",
] as const;
export const VOCABULARY_SORTS = ["recent", "alphabetical", "most_met"] as const;

export const VOCABULARY_TERM_MAX_LENGTH = 120;
export const VOCABULARY_SEARCH_MAX_LENGTH = 80;
export const PHONETIC_MAX_LENGTH = 120;
export const SENSE_DEFINITION_MAX_LENGTH = 1000;
export const SENSE_TRANSLATION_MAX_LENGTH = 300;
export const SENSE_EXAMPLE_MAX_LENGTH = 500;
export const SENSE_NOTE_MAX_LENGTH = 1000;
export const SIGHTING_LINE_MAX_LENGTH = 500;
export const SIGHTING_NOTE_MAX_LENGTH = 1000;
export const WORD_SOURCE_URL_MAX_LENGTH = 300;
export const PRONUNCIATION_SOURCE_MAX_LENGTH = 400;
export const PRONUNCIATION_SOURCE_PREFIX = "https://upload.wikimedia.org/";
export const LOOKUP_SENSES_MAX = 30;

export const partOfSpeechSchema = z.enum(PARTS_OF_SPEECH);
export const senseSourceSchema = z.enum(SENSE_SOURCES);
export const translationOriginSchema = z.enum(TRANSLATION_ORIGINS);
export const translationOutcomeSchema = z.enum(TRANSLATION_OUTCOMES);
export const vocabularySortSchema = z.enum(VOCABULARY_SORTS);

export const vocabularyTermSchema = z
  .string()
  .trim()
  .min(1)
  .max(VOCABULARY_TERM_MAX_LENGTH);

function optionalText(maxLength: number) {
  return z.string().trim().max(maxLength).nullable();
}

const idTextSchema = z.string().regex(LEARNING_ID_TEXT_PATTERN);
const seasonTextSchema = z.string().regex(/^(0|[1-9]\d{0,3})$/);

export const pronunciationSourceSchema = z
  .string()
  .max(PRONUNCIATION_SOURCE_MAX_LENGTH)
  .startsWith(PRONUNCIATION_SOURCE_PREFIX);

export const vocabularyLookupQuerySchema = z.strictObject({
  term: vocabularyTermSchema,
});

export const lookupSenseSchema = z.strictObject({
  partOfSpeech: partOfSpeechSchema,
  definition: z.string().min(1).max(SENSE_DEFINITION_MAX_LENGTH),
  translation: z.string().min(1).max(SENSE_TRANSLATION_MAX_LENGTH).nullable(),
  translationOrigin: translationOriginSchema.nullable(),
  example: z.string().min(1).max(SENSE_EXAMPLE_MAX_LENGTH).nullable(),
});

export const vocabularyLookupResponseSchema = z.strictObject({
  term: z.string().min(1),
  headword: z.string().min(1),
  found: z.boolean(),
  phonetic: z.string().min(1).max(PHONETIC_MAX_LENGTH).nullable(),
  pronunciationSource: pronunciationSourceSchema.nullable(),
  sourceUrl: z.string().min(1).max(WORD_SOURCE_URL_MAX_LENGTH).nullable(),
  senses: z.array(lookupSenseSchema).max(LOOKUP_SENSES_MAX),
  termTranslation: z
    .string()
    .min(1)
    .max(SENSE_TRANSLATION_MAX_LENGTH)
    .nullable(),
  translation: translationOutcomeSchema,
});

const senseTextShape = {
  partOfSpeech: partOfSpeechSchema,
  definition: optionalText(SENSE_DEFINITION_MAX_LENGTH),
  translation: optionalText(SENSE_TRANSLATION_MAX_LENGTH),
  example: optionalText(SENSE_EXAMPLE_MAX_LENGTH),
  ownNote: optionalText(SENSE_NOTE_MAX_LENGTH),
};

export const senseInputSchema = z.strictObject({
  ...senseTextShape,
  source: senseSourceSchema,
});

export const senseUpdateInputSchema = z.strictObject(senseTextShape);

export const sightingPlaceInputSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("episode"), episodeId: learningIdSchema }),
  z.strictObject({
    kind: z.literal("book"),
    bookId: learningIdSchema,
    page: bookPageSchema.nullable(),
  }),
  z.strictObject({ kind: z.literal("video"), videoId: learningIdSchema }),
]);

export const sightingInputSchema = z.strictObject({
  place: sightingPlaceInputSchema,
  day: calendarDateSchema.optional(),
  line: optionalText(SIGHTING_LINE_MAX_LENGTH),
  contextNote: optionalText(SIGHTING_NOTE_MAX_LENGTH),
});

export const sightingUpdateInputSchema = z.strictObject({
  day: calendarDateSchema,
  line: optionalText(SIGHTING_LINE_MAX_LENGTH),
  contextNote: optionalText(SIGHTING_NOTE_MAX_LENGTH),
  page: bookPageSchema.nullable(),
});

export const newWordInputSchema = z.strictObject({
  term: vocabularyTermSchema,
  phonetic: optionalText(PHONETIC_MAX_LENGTH),
  pronunciationSource: pronunciationSourceSchema.nullable(),
  sourceUrl: optionalText(WORD_SOURCE_URL_MAX_LENGTH),
  sense: senseInputSchema,
  sighting: sightingInputSchema,
});

export const newSenseInputSchema = z.strictObject({
  sense: senseInputSchema,
  sighting: sightingInputSchema,
});

export const sightingPlaceSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("episode"),
    seriesId: learningIdSchema,
    seriesName: z.string().min(1),
    episodeId: learningIdSchema,
    season: z.int().min(0),
    number: z.int().min(1),
    title: z.string(),
  }),
  z.strictObject({
    kind: z.literal("book"),
    bookId: learningIdSchema,
    title: z.string().min(1),
    page: bookPageSchema.nullable(),
  }),
  z.strictObject({
    kind: z.literal("video"),
    videoId: learningIdSchema,
    title: z.string().min(1),
    channel: z.string().min(1),
  }),
]);

export const sightingSchema = z.strictObject({
  id: learningIdSchema,
  place: sightingPlaceSchema,
  day: calendarDateSchema,
  line: z.string().min(1).nullable(),
  contextNote: z.string().min(1).nullable(),
});

export const senseSchema = z.strictObject({
  id: learningIdSchema,
  partOfSpeech: partOfSpeechSchema,
  definition: z.string().min(1).nullable(),
  translation: z.string().min(1).nullable(),
  example: z.string().min(1).nullable(),
  source: senseSourceSchema,
  ownNote: z.string().min(1).nullable(),
  sightings: z.array(sightingSchema),
});

export const wordDetailSchema = z.strictObject({
  id: learningIdSchema,
  term: z.string().min(1),
  phonetic: z.string().min(1).nullable(),
  audioUrl: z.string().min(1).nullable(),
  sourceUrl: z.string().min(1).nullable(),
  senses: z.array(senseSchema),
  sightingCount: learningCountSchema,
});

export const wordMatchQuerySchema = z.strictObject({
  term: vocabularyTermSchema,
});

export const wordMatchResponseSchema = z.strictObject({
  word: wordDetailSchema.nullable(),
});

export const wordListQuerySchema = z.strictObject({
  q: z.string().trim().max(VOCABULARY_SEARCH_MAX_LENGTH).optional(),
  seriesId: idTextSchema.optional(),
  season: seasonTextSchema.optional(),
  episodeId: idTextSchema.optional(),
  bookId: idTextSchema.optional(),
  videoId: idTextSchema.optional(),
  sort: vocabularySortSchema.optional(),
});

export const latestSightingSchema = z.strictObject({
  place: sightingPlaceSchema,
  day: calendarDateSchema,
  line: z.string().min(1).nullable(),
});

export const wordSummarySchema = z.strictObject({
  id: learningIdSchema,
  term: z.string().min(1),
  phonetic: z.string().min(1).nullable(),
  meanings: z.array(z.string().min(1)),
  sightingCount: learningCountSchema,
  latest: latestSightingSchema.nullable(),
});

export const vocabularyEpisodeFilterSchema = z.strictObject({
  episodeId: learningIdSchema,
  number: z.int().min(1),
  title: z.string(),
});

export const vocabularySeasonFilterSchema = z.strictObject({
  number: z.int().min(0),
  episodes: z.array(vocabularyEpisodeFilterSchema),
});

export const vocabularySeriesFilterSchema = z.strictObject({
  seriesId: learningIdSchema,
  name: z.string().min(1),
  seasons: z.array(vocabularySeasonFilterSchema),
});

export const vocabularyBookFilterSchema = z.strictObject({
  bookId: learningIdSchema,
  title: z.string().min(1),
});

export const vocabularyVideoFilterSchema = z.strictObject({
  videoId: learningIdSchema,
  title: z.string().min(1),
});

export const vocabularyFiltersSchema = z.strictObject({
  series: z.array(vocabularySeriesFilterSchema),
  books: z.array(vocabularyBookFilterSchema),
  videos: z.array(vocabularyVideoFilterSchema),
});

export const wordListResponseSchema = z.strictObject({
  words: z.array(wordSummarySchema),
  wordCount: learningCountSchema,
  filters: vocabularyFiltersSchema,
});

export type PartOfSpeech = z.infer<typeof partOfSpeechSchema>;
export type SenseSource = z.infer<typeof senseSourceSchema>;
export type TranslationOrigin = z.infer<typeof translationOriginSchema>;
export type TranslationOutcome = z.infer<typeof translationOutcomeSchema>;
export type VocabularySort = z.infer<typeof vocabularySortSchema>;
export type VocabularyLookupQuery = z.infer<typeof vocabularyLookupQuerySchema>;
export type LookupSense = z.infer<typeof lookupSenseSchema>;
export type VocabularyLookupResponse = z.infer<
  typeof vocabularyLookupResponseSchema
>;
export type SenseInput = z.infer<typeof senseInputSchema>;
export type SenseUpdateInput = z.infer<typeof senseUpdateInputSchema>;
export type SightingPlaceInput = z.infer<typeof sightingPlaceInputSchema>;
export type SightingInput = z.infer<typeof sightingInputSchema>;
export type SightingUpdateInput = z.infer<typeof sightingUpdateInputSchema>;
export type NewWordInput = z.infer<typeof newWordInputSchema>;
export type NewSenseInput = z.infer<typeof newSenseInputSchema>;
export type SightingPlace = z.infer<typeof sightingPlaceSchema>;
export type Sighting = z.infer<typeof sightingSchema>;
export type Sense = z.infer<typeof senseSchema>;
export type WordDetail = z.infer<typeof wordDetailSchema>;
export type WordMatchQuery = z.infer<typeof wordMatchQuerySchema>;
export type WordMatchResponse = z.infer<typeof wordMatchResponseSchema>;
export type WordListQuery = z.infer<typeof wordListQuerySchema>;
export type LatestSighting = z.infer<typeof latestSightingSchema>;
export type WordSummary = z.infer<typeof wordSummarySchema>;
export type VocabularyFilters = z.infer<typeof vocabularyFiltersSchema>;
export type VocabularySeriesFilter = z.infer<
  typeof vocabularySeriesFilterSchema
>;
export type VocabularyBookFilter = z.infer<typeof vocabularyBookFilterSchema>;
export type VocabularyVideoFilter = z.infer<typeof vocabularyVideoFilterSchema>;
export type WordListResponse = z.infer<typeof wordListResponseSchema>;
