import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import {
  learningCountSchema,
  learningIdSchema,
  placeWordSchema,
} from "./shared.js";

export const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
export const YOUTUBE_CHANNEL_ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
export const VIDEO_LINK_MAX_LENGTH = 500;
export const VIDEO_TITLE_MAX_LENGTH = 200;
export const VIDEO_CHANNEL_MAX_LENGTH = 120;
export const VIDEO_DURATION_MIN_SECONDS = 1;
export const VIDEO_DURATION_MAX_SECONDS = 86_400;
export const VIDEO_THUMBNAIL_PREFIX = "https://i.ytimg.com/";
export const VIDEO_THUMBNAIL_MAX_LENGTH = 300;

export const VIDEO_METADATA_SOURCES = [
  "youtube_data",
  "oembed",
  "none",
] as const;
export const VIDEO_METADATA_GAPS = [
  "no_key",
  "key_refused",
  "quota_used_up",
  "youtube_unreachable",
  "no_duration",
  "details_withheld",
] as const;
export const VIDEO_LINK_REFUSALS = [
  "not_a_link",
  "another_site",
  "youtube_music",
  "not_a_video",
] as const;

export const youtubeIdSchema = z.string().regex(YOUTUBE_ID_PATTERN);
export const youtubeChannelIdSchema = z
  .string()
  .regex(YOUTUBE_CHANNEL_ID_PATTERN);
export const videoTitleSchema = z
  .string()
  .trim()
  .min(1)
  .max(VIDEO_TITLE_MAX_LENGTH);
export const videoChannelNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(VIDEO_CHANNEL_MAX_LENGTH);
export const videoDurationSecondsSchema = z
  .int()
  .min(VIDEO_DURATION_MIN_SECONDS)
  .max(VIDEO_DURATION_MAX_SECONDS);
export const videoThumbnailUrlSchema = z
  .string()
  .max(VIDEO_THUMBNAIL_MAX_LENGTH)
  .startsWith(VIDEO_THUMBNAIL_PREFIX);
export const videoMetadataSourceSchema = z.enum(VIDEO_METADATA_SOURCES);
export const videoMetadataGapSchema = z.enum(VIDEO_METADATA_GAPS);
export const videoLinkRefusalSchema = z.enum(VIDEO_LINK_REFUSALS);

export const videoPreviewQuerySchema = z.strictObject({
  url: z.string().trim().min(1).max(VIDEO_LINK_MAX_LENGTH),
});

export const videoPreviewSchema = z.strictObject({
  outcome: z.literal("preview"),
  youtubeId: youtubeIdSchema,
  title: videoTitleSchema.nullable(),
  channel: videoChannelNameSchema.nullable(),
  channelId: youtubeChannelIdSchema.nullable(),
  durationSeconds: videoDurationSecondsSchema.nullable(),
  thumbnailUrl: videoThumbnailUrlSchema,
  source: videoMetadataSourceSchema,
  gap: videoMetadataGapSchema.nullable(),
  alreadyWatchedOn: calendarDateSchema.nullable(),
});

export const videoPreviewResponseSchema = z.discriminatedUnion("outcome", [
  videoPreviewSchema,
  z.strictObject({
    outcome: z.literal("refused"),
    reason: videoLinkRefusalSchema,
  }),
  z.strictObject({ outcome: z.literal("unknown_video") }),
]);

export const videoInputSchema = z.strictObject({
  youtubeId: youtubeIdSchema,
  title: videoTitleSchema,
  channel: videoChannelNameSchema,
  channelId: youtubeChannelIdSchema.nullable(),
  durationSeconds: videoDurationSecondsSchema,
  thumbnailUrl: videoThumbnailUrlSchema,
  day: calendarDateSchema.optional(),
});

export const videoUpdateInputSchema = z.strictObject({
  day: calendarDateSchema,
  durationSeconds: videoDurationSecondsSchema,
});

export const videoSchema = z.strictObject({
  id: learningIdSchema,
  youtubeId: youtubeIdSchema,
  title: z.string().min(1),
  channel: z.string().min(1),
  channelKey: z.string().min(1),
  durationSeconds: videoDurationSecondsSchema,
  thumbnailUrl: videoThumbnailUrlSchema,
  day: calendarDateSchema,
  wordCount: learningCountSchema,
});

export const videoChannelSchema = z.strictObject({
  key: z.string().min(1),
  name: z.string().min(1),
  videoCount: learningCountSchema,
  totalSeconds: learningCountSchema,
  lastWatchedOn: calendarDateSchema,
});

export const videoListResponseSchema = z.strictObject({
  videos: z.array(videoSchema),
  channels: z.array(videoChannelSchema),
});

export const videoDetailSchema = videoSchema.extend({
  watchUrl: z.string().min(1),
  words: z.array(placeWordSchema),
  sightingCount: learningCountSchema,
});

export const englishWeekQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
});

export const englishWeekSchema = z.strictObject({
  weekStart: calendarDateSchema,
  weekEnd: calendarDateSchema,
  episodeCount: learningCountSchema,
  episodeMinutes: z.int().positive(),
  seriesSeconds: learningCountSchema,
  videoCount: learningCountSchema,
  videoSeconds: learningCountSchema,
  totalSeconds: learningCountSchema,
  goalHours: z.number().positive(),
});

export type VideoMetadataSource = z.infer<typeof videoMetadataSourceSchema>;
export type VideoMetadataGap = z.infer<typeof videoMetadataGapSchema>;
export type VideoLinkRefusal = z.infer<typeof videoLinkRefusalSchema>;
export type VideoPreviewQuery = z.infer<typeof videoPreviewQuerySchema>;
export type VideoPreview = z.infer<typeof videoPreviewSchema>;
export type VideoPreviewResponse = z.infer<typeof videoPreviewResponseSchema>;
export type VideoInput = z.infer<typeof videoInputSchema>;
export type VideoUpdateInput = z.infer<typeof videoUpdateInputSchema>;
export type Video = z.infer<typeof videoSchema>;
export type VideoChannel = z.infer<typeof videoChannelSchema>;
export type VideoListResponse = z.infer<typeof videoListResponseSchema>;
export type VideoDetail = z.infer<typeof videoDetailSchema>;
export type EnglishWeekQuery = z.infer<typeof englishWeekQuerySchema>;
export type EnglishWeek = z.infer<typeof englishWeekSchema>;
