import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { bookPageSchema } from "./books.js";
import { episodePositionSchema, viewingSchema } from "./series.js";
import {
  learningCountSchema,
  learningIdSchema,
  viewingLanguagesSchema,
} from "./shared.js";

export const learningDayPathSchema = z.strictObject({
  date: calendarDateSchema,
});

export const dayViewingSchema = viewingSchema.extend({
  seriesId: learningIdSchema,
  seriesName: z.string().min(1),
  wordCount: learningCountSchema,
});

export const dayReadingSchema = z.strictObject({
  bookId: learningIdSchema,
  title: z.string().min(1),
  page: bookPageSchema,
  pagesRead: learningCountSchema,
});

export const learningDayTotalsSchema = z.strictObject({
  episodes: learningCountSchema,
  episodesByAudio: z.strictObject({
    english: learningCountSchema,
    french: learningCountSchema,
  }),
  pagesRead: learningCountSchema,
});

export const watchedSeriesSchema = z.strictObject({
  seriesId: learningIdSchema,
  name: z.string().min(1),
  next: episodePositionSchema.nullable(),
  defaults: viewingLanguagesSchema,
});

export const bookBeingReadSchema = z.strictObject({
  bookId: learningIdSchema,
  title: z.string().min(1),
  pageCount: bookPageSchema.nullable(),
  pageOnDay: bookPageSchema.nullable(),
  pageBefore: bookPageSchema.nullable(),
});

export const learningDayResponseSchema = z.strictObject({
  date: calendarDateSchema,
  viewings: z.array(dayViewingSchema),
  reading: z.array(dayReadingSchema),
  totals: learningDayTotalsSchema,
  watching: z.array(watchedSeriesSchema),
  books: z.array(bookBeingReadSchema),
});

export type LearningDayPath = z.infer<typeof learningDayPathSchema>;
export type DayViewing = z.infer<typeof dayViewingSchema>;
export type DayReading = z.infer<typeof dayReadingSchema>;
export type LearningDayTotals = z.infer<typeof learningDayTotalsSchema>;
export type WatchedSeries = z.infer<typeof watchedSeriesSchema>;
export type BookBeingRead = z.infer<typeof bookBeingReadSchema>;
export type LearningDayResponse = z.infer<typeof learningDayResponseSchema>;
