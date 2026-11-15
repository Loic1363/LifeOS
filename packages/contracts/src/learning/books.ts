import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import {
  LEARNING_TITLE_MAX_LENGTH,
  catalogSearchTextSchema,
  coverUrlSchema,
  learningCountSchema,
  learningIdSchema,
  learningLanguageSchema,
  learningStatusSchema,
  placeWordSchema,
} from "./shared.js";

export const BOOK_AUTHORS_MAX = 10;
export const BOOK_AUTHOR_MAX_LENGTH = 120;
export const BOOK_PAGE_COUNT_MAX = 20_000;
export const OPEN_LIBRARY_WORK_KEY_PATTERN = /^OL\d{1,12}W$/;
export const OPEN_LIBRARY_EDITION_KEY_PATTERN = /^OL\d{1,12}M$/;
export const LEARNING_ID_TEXT_PATTERN = /^[1-9]\d{0,8}$/;
export const COVER_UPLOAD_MAX_BYTES = 2_000_000;
export const COVER_UPLOAD_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const COVER_UPLOAD_LONGEST_SIDE_PX = 1200;

export const bookTitleSchema = z
  .string()
  .trim()
  .min(1)
  .max(LEARNING_TITLE_MAX_LENGTH);

export const bookAuthorsSchema = z
  .array(z.string().trim().min(1).max(BOOK_AUTHOR_MAX_LENGTH))
  .max(BOOK_AUTHORS_MAX);

export const bookPageSchema = z.int().min(1).max(BOOK_PAGE_COUNT_MAX);

const workKeySchema = z.string().regex(OPEN_LIBRARY_WORK_KEY_PATTERN);
const editionKeySchema = z.string().regex(OPEN_LIBRARY_EDITION_KEY_PATTERN);

export const bookSearchQuerySchema = z.strictObject({
  q: catalogSearchTextSchema,
  language: learningLanguageSchema,
});

export const bookSearchResultSchema = z.strictObject({
  workKey: workKeySchema,
  editionKey: editionKeySchema.nullable(),
  title: z.string().min(1),
  authors: z.array(z.string()),
  firstPublishYear: z.int().nullable(),
  language: learningLanguageSchema.nullable(),
  pageCount: bookPageSchema.nullable(),
  coverId: learningIdSchema.nullable(),
  added: z.boolean(),
});

export const bookSearchResponseSchema = z.strictObject({
  results: z.array(bookSearchResultSchema),
});

const bookDescriptionShape = {
  title: bookTitleSchema,
  authors: bookAuthorsSchema,
  language: learningLanguageSchema,
  pageCount: bookPageSchema.nullable(),
};

export const catalogBookInputSchema = z.strictObject({
  source: z.literal("open_library"),
  workKey: workKeySchema,
  editionKey: editionKeySchema.nullable(),
  coverId: learningIdSchema.nullable(),
  ...bookDescriptionShape,
});

export const manualBookInputSchema = z.strictObject({
  source: z.literal("manual"),
  ...bookDescriptionShape,
});

export const addBookInputSchema = z.discriminatedUnion("source", [
  catalogBookInputSchema,
  manualBookInputSchema,
]);

export const bookSummarySchema = z.strictObject({
  id: learningIdSchema,
  title: z.string().min(1),
  authors: z.array(z.string()),
  language: learningLanguageSchema,
  pageCount: bookPageSchema.nullable(),
  status: learningStatusSchema,
  coverUrl: coverUrlSchema,
  currentPage: bookPageSchema.nullable(),
  startedOn: calendarDateSchema.nullable(),
  finishedOn: calendarDateSchema.nullable(),
});

export const bookListResponseSchema = z.strictObject({
  books: z.array(bookSummarySchema),
});

export const readingEntrySchema = z.strictObject({
  day: calendarDateSchema,
  page: bookPageSchema,
  pagesRead: learningCountSchema,
});

export const bookWordSchema = placeWordSchema.extend({
  page: bookPageSchema.nullable(),
});

export const bookDetailSchema = bookSummarySchema.extend({
  openLibraryUrl: z.string().nullable(),
  progress: z.array(readingEntrySchema),
  words: z.array(bookWordSchema),
  sightingCount: learningCountSchema,
});

export const bookUpdateInputSchema = z.strictObject({
  ...bookDescriptionShape,
  status: learningStatusSchema,
  day: calendarDateSchema.optional(),
});

export const readingProgressInputSchema = z.strictObject({
  page: bookPageSchema,
});

export const readingProgressPathSchema = z.strictObject({
  id: z.string().regex(LEARNING_ID_TEXT_PATTERN),
  date: calendarDateSchema,
});

export type BookSearchQuery = z.infer<typeof bookSearchQuerySchema>;
export type BookSearchResult = z.infer<typeof bookSearchResultSchema>;
export type BookSearchResponse = z.infer<typeof bookSearchResponseSchema>;
export type CatalogBookInput = z.infer<typeof catalogBookInputSchema>;
export type ManualBookInput = z.infer<typeof manualBookInputSchema>;
export type AddBookInput = z.infer<typeof addBookInputSchema>;
export type BookSummary = z.infer<typeof bookSummarySchema>;
export type BookListResponse = z.infer<typeof bookListResponseSchema>;
export type ReadingEntry = z.infer<typeof readingEntrySchema>;
export type BookWord = z.infer<typeof bookWordSchema>;
export type BookDetail = z.infer<typeof bookDetailSchema>;
export type BookUpdateInput = z.infer<typeof bookUpdateInputSchema>;
export type ReadingProgressInput = z.infer<typeof readingProgressInputSchema>;
export type ReadingProgressPath = z.infer<typeof readingProgressPathSchema>;
