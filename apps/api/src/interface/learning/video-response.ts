import {
  type EnglishWeek as EnglishWeekResponse,
  type Video as VideoResponse,
  type VideoDetail,
  type VideoListResponse,
  type VideoPreviewResponse,
  englishWeekSchema,
  videoDetailSchema,
  videoListResponseSchema,
  videoPreviewResponseSchema,
} from "@lifeos/contracts";
import type { EnglishWeek } from "../../application/learning/get-english-week.js";
import type {
  VideoLibrary,
  VideoOfChannel,
} from "../../application/learning/manage-videos.js";
import type { VideoPreviewOutcome } from "../../application/learning/preview-video.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { EPISODE_EQUIVALENT_MINUTES } from "../../domain/learning/english-time.js";
import {
  type PlaceWord,
  sightingsInVideo,
  wordsByVideo,
} from "../../domain/learning/vocabulary-places.js";
import type { Word } from "../../domain/learning/vocabulary.js";
import { watchUrlOf } from "../../domain/learning/youtube-link.js";

function videoFields(
  { video, channelKey }: VideoOfChannel,
  words: readonly PlaceWord[],
): VideoResponse {
  return {
    id: video.id,
    youtubeId: video.youtubeId,
    title: video.title,
    channel: video.channel,
    channelKey,
    durationSeconds: video.durationSeconds,
    thumbnailUrl: video.thumbnailUrl,
    day: formatCalendarDate(video.day),
    wordCount: words.length,
  };
}

export function toVideoPreviewResponse(
  preview: VideoPreviewOutcome,
): VideoPreviewResponse {
  if (preview.outcome !== "preview") {
    return videoPreviewResponseSchema.parse(preview);
  }
  const { video } = preview;
  return videoPreviewResponseSchema.parse({
    outcome: "preview",
    ...video,
    alreadyWatchedOn:
      video.alreadyWatchedOn === null
        ? null
        : formatCalendarDate(video.alreadyWatchedOn),
  });
}

export function toVideoListResponse(
  library: VideoLibrary,
  words: readonly Word[],
): VideoListResponse {
  const met = wordsByVideo(words);
  return videoListResponseSchema.parse({
    videos: library.videos.map((entry) =>
      videoFields(entry, met.get(entry.video.id) ?? []),
    ),
    channels: library.channels.map((channel) => ({
      ...channel,
      lastWatchedOn: formatCalendarDate(channel.lastWatchedOn),
    })),
  });
}

export function toVideoDetail(
  entry: VideoOfChannel,
  words: readonly Word[],
): VideoDetail {
  const met = wordsByVideo(words).get(entry.video.id) ?? [];
  return videoDetailSchema.parse({
    ...videoFields(entry, met),
    watchUrl: watchUrlOf(entry.video.youtubeId),
    words: met,
    sightingCount: sightingsInVideo(words, entry.video.id),
  });
}

export function toEnglishWeekResponse(week: EnglishWeek): EnglishWeekResponse {
  return englishWeekSchema.parse({
    weekStart: formatCalendarDate(week.from),
    weekEnd: formatCalendarDate(week.to),
    episodeCount: week.episodeCount,
    episodeMinutes: EPISODE_EQUIVALENT_MINUTES,
    seriesSeconds: week.seriesSeconds,
    videoCount: week.videoCount,
    videoSeconds: week.videoSeconds,
    totalSeconds: week.totalSeconds,
    goalHours: week.goalHours,
  });
}
