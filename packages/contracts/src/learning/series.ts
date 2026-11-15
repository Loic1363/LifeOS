import { z } from "zod";
import { calendarDateSchema, instantSchema } from "../common/calendar.js";
import {
  catalogSearchTextSchema,
  coverUrlSchema,
  learningCountSchema,
  learningIdSchema,
  learningLanguageSchema,
  learningStatusSchema,
  placeWordSchema,
  subtitleChoiceSchema,
  viewingLanguagesSchema,
} from "./shared.js";

const yearSchema = z.int().min(1900).max(2200).nullable();
const seasonNumberSchema = z.int().min(0);
const episodeNumberSchema = z.int().min(1);

export const seriesSearchQuerySchema = z.strictObject({
  q: catalogSearchTextSchema,
});

export const seriesSearchResultSchema = z.strictObject({
  tvmazeId: learningIdSchema,
  name: z.string().min(1),
  premieredYear: yearSchema,
  endedYear: yearSchema,
  network: z.string().nullable(),
  added: z.boolean(),
});

export const seriesSearchResponseSchema = z.strictObject({
  results: z.array(seriesSearchResultSchema),
});

export const addSeriesInputSchema = z.strictObject({
  tvmazeId: learningIdSchema,
});

export const episodePositionSchema = z.strictObject({
  episodeId: learningIdSchema,
  season: seasonNumberSchema,
  number: episodeNumberSchema,
  title: z.string(),
});

export const latestViewingPositionSchema = z.strictObject({
  season: seasonNumberSchema,
  number: episodeNumberSchema,
  seasonEpisodeCount: learningCountSchema,
});

export const seriesProgressSchema = z.strictObject({
  episodeCount: learningCountSchema,
  watchedEpisodes: learningCountSchema,
  viewingCount: learningCountSchema,
  latest: latestViewingPositionSchema.nullable(),
  next: episodePositionSchema.nullable(),
});

export const seriesSummarySchema = z.strictObject({
  id: learningIdSchema,
  name: z.string().min(1),
  premieredYear: yearSchema,
  endedYear: yearSchema,
  network: z.string().nullable(),
  status: learningStatusSchema,
  coverUrl: coverUrlSchema,
  progress: seriesProgressSchema,
  wordCount: learningCountSchema,
});

export const seriesListResponseSchema = z.strictObject({
  series: z.array(seriesSummarySchema),
});

export const seriesEpisodeSchema = z.strictObject({
  id: learningIdSchema,
  number: episodeNumberSchema,
  title: z.string(),
  airDate: calendarDateSchema.nullable(),
  viewingCount: learningCountSchema,
  words: z.array(placeWordSchema),
});

export const seriesSeasonSchema = z.strictObject({
  number: seasonNumberSchema,
  wordCount: learningCountSchema,
  episodes: z.array(seriesEpisodeSchema),
});

export const viewingSchema = z.strictObject({
  id: learningIdSchema,
  episodeId: learningIdSchema,
  season: seasonNumberSchema,
  number: episodeNumberSchema,
  title: z.string(),
  day: calendarDateSchema,
  audioLanguage: learningLanguageSchema,
  subtitles: subtitleChoiceSchema,
});

export const seriesDetailSchema = seriesSummarySchema.extend({
  tvmazeUrl: z.string().nullable(),
  refreshedAt: instantSchema,
  seasons: z.array(seriesSeasonSchema),
  viewings: z.array(viewingSchema),
  viewingDefaults: viewingLanguagesSchema,
  sightingCount: learningCountSchema,
});

export const seriesUpdateInputSchema = z.strictObject({
  status: learningStatusSchema,
});

export const viewingInputSchema = z.strictObject({
  episodeId: learningIdSchema,
  day: calendarDateSchema.optional(),
  audioLanguage: learningLanguageSchema.optional(),
  subtitles: subtitleChoiceSchema.optional(),
});

export const nextViewingInputSchema = z.strictObject({
  day: calendarDateSchema.optional(),
  audioLanguage: learningLanguageSchema.optional(),
  subtitles: subtitleChoiceSchema.optional(),
});

export const viewingUpdateInputSchema = z.strictObject({
  episodeId: learningIdSchema,
  day: calendarDateSchema,
  audioLanguage: learningLanguageSchema,
  subtitles: subtitleChoiceSchema,
});

export type SeriesSearchQuery = z.infer<typeof seriesSearchQuerySchema>;
export type SeriesSearchResult = z.infer<typeof seriesSearchResultSchema>;
export type SeriesSearchResponse = z.infer<typeof seriesSearchResponseSchema>;
export type AddSeriesInput = z.infer<typeof addSeriesInputSchema>;
export type EpisodePosition = z.infer<typeof episodePositionSchema>;
export type LatestViewingPosition = z.infer<typeof latestViewingPositionSchema>;
export type SeriesProgress = z.infer<typeof seriesProgressSchema>;
export type SeriesSummary = z.infer<typeof seriesSummarySchema>;
export type SeriesListResponse = z.infer<typeof seriesListResponseSchema>;
export type SeriesEpisode = z.infer<typeof seriesEpisodeSchema>;
export type SeriesSeason = z.infer<typeof seriesSeasonSchema>;
export type Viewing = z.infer<typeof viewingSchema>;
export type SeriesDetail = z.infer<typeof seriesDetailSchema>;
export type SeriesUpdateInput = z.infer<typeof seriesUpdateInputSchema>;
export type ViewingInput = z.infer<typeof viewingInputSchema>;
export type NextViewingInput = z.infer<typeof nextViewingInputSchema>;
export type ViewingUpdateInput = z.infer<typeof viewingUpdateInputSchema>;
