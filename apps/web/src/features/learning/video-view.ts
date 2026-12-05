import {
  VIDEO_CHANNEL_MAX_LENGTH,
  VIDEO_TITLE_MAX_LENGTH,
  type CalendarDateText,
  type EnglishWeek,
  type Video,
  type VideoChannel,
  type VideoInput,
  type VideoLinkRefusal,
  type VideoPreview,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatChannelSummary,
  formatDayMonthYear,
  formatEnglishWeekParts,
  formatEnglishWeekTotal,
  formatEpisodeEquivalence,
  formatVideoLength,
  formatWeekdaySpan,
  formatWordCount,
} from "../../style";
import { parseVideoLength } from "./video-length";

export type VideoGrouping = "date" | "channel";

export const GROUPING_OPTIONS = [
  { value: "date", label: "By date" },
  { value: "channel", label: "By channel" },
] as const;

export const VIDEO_LINK_FIELD = "Paste a YouTube link";
export const LOOKING_UP = "Looking the video up…";
export const NO_VIDEO =
  "No video yet. Paste the link of a YouTube video above to add the first one.";
export const UNKNOWN_VIDEO =
  "YouTube doesn't know this video, or it is private.";
export const PREVIEW_FAILED =
  "The video couldn't be looked up. LifeOS didn't answer.";
export const OPEN_ON_YOUTUBE = "Open on YouTube";
export const NO_WORD_IN_VIDEO = "No word noted in this video yet.";

export const LINK_REFUSALS: Readonly<Record<VideoLinkRefusal, string>> = {
  not_a_link:
    "That isn't a link. Paste the link of a YouTube video, such as youtube.com/watch?v=… or youtu.be/…",
  another_site:
    "Only YouTube links are accepted: youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…",
  youtube_music:
    "YouTube Music links aren't accepted. Paste the link of the video on youtube.com.",
  not_a_video:
    "This YouTube link doesn't lead to one video. Paste the link of a video, not of a playlist, a channel or a search.",
};

const DURATION_ONLY = "Type the duration to add the video.";
const EVERYTHING =
  "Type the title, the channel and the duration to add the video anyway.";
const SEPARATOR = " · ";

export function gapNote(
  preview: Pick<VideoPreview, "gap" | "source">,
): string | null {
  switch (preview.gap) {
    case null:
      return null;
    case "no_key":
      return `No YouTube key is set, so YouTube gives no duration. ${DURATION_ONLY}`;
    case "key_refused":
      return `YouTube refused the key of LifeOS, so it gives no duration. ${DURATION_ONLY}`;
    case "quota_used_up":
      return `Today's YouTube allowance is used up, so it gives no duration. ${DURATION_ONLY}`;
    case "no_duration":
      return `YouTube gives no duration for this video, as for a live one. ${DURATION_ONLY}`;
    case "details_withheld":
      return `YouTube doesn't share the details of this video. ${EVERYTHING}`;
    case "youtube_unreachable":
      return preview.source === "none"
        ? `YouTube can't be reached. ${EVERYTHING}`
        : `YouTube didn't answer in time for the duration. ${DURATION_ONLY}`;
  }
}

export interface VideoDraft {
  readonly title: string;
  readonly channel: string;
  readonly duration: string;
}

export interface FieldsAsked {
  readonly title: boolean;
  readonly channel: boolean;
  readonly duration: boolean;
}

export function fieldsAsked(preview: VideoPreview): FieldsAsked {
  return {
    title: preview.title === null,
    channel: preview.channel === null,
    duration: preview.durationSeconds === null,
  };
}

export function draftOfPreview(preview: VideoPreview): VideoDraft {
  return {
    title: preview.title ?? "",
    channel: preview.channel ?? "",
    duration:
      preview.durationSeconds === null
        ? ""
        : formatVideoLength(preview.durationSeconds),
  };
}

function textWithin(text: string, maximum: number): string | null {
  const trimmed = text.trim();
  return trimmed === "" || trimmed.length > maximum ? null : trimmed;
}

export function videoInputOf(
  preview: VideoPreview,
  draft: VideoDraft,
  day: CalendarDateText | undefined,
): VideoInput | null {
  const title = textWithin(draft.title, VIDEO_TITLE_MAX_LENGTH);
  const channel = textWithin(draft.channel, VIDEO_CHANNEL_MAX_LENGTH);
  const durationSeconds =
    preview.durationSeconds ?? parseVideoLength(draft.duration);
  if (title === null || channel === null || durationSeconds === null) {
    return null;
  }
  return {
    youtubeId: preview.youtubeId,
    title,
    channel,
    channelId: preview.channelId,
    durationSeconds,
    thumbnailUrl: preview.thumbnailUrl,
    ...(day === undefined ? {} : { day }),
  };
}

export function dayText(day: CalendarDateText): string {
  return formatDayMonthYear(toLocalDate(day));
}

export function alreadyWatchedNote(preview: VideoPreview): string | null {
  return preview.alreadyWatchedOn === null
    ? null
    : `Already watched on ${dayText(preview.alreadyWatchedOn)}`;
}

export type CaptionedVideo = Pick<
  Video,
  "channel" | "durationSeconds" | "day" | "wordCount"
>;

export function videoCaptionLines(
  video: CaptionedVideo,
  withChannel = true,
): readonly [string, string] {
  const length = formatVideoLength(video.durationSeconds);
  return [
    withChannel ? `${video.channel}${SEPARATOR}${length}` : length,
    `${dayText(video.day)}${SEPARATOR}${formatWordCount(video.wordCount)}`,
  ];
}

export function videoCaption(
  video: CaptionedVideo,
  withChannel = true,
): string {
  return videoCaptionLines(video, withChannel).join(SEPARATOR);
}

export function viewingLine(
  video: Pick<Video, "durationSeconds" | "day">,
): string {
  return `${formatVideoLength(video.durationSeconds)}${SEPARATOR}Watched ${dayText(video.day)}`;
}

export interface ChannelGroup {
  readonly channel: VideoChannel;
  readonly heading: string;
  readonly videos: readonly Video[];
}

export function channelHeading(channel: VideoChannel): string {
  return `${formatChannelSummary(channel)}${SEPARATOR}Last watched ${dayText(channel.lastWatchedOn)}`;
}

export function videosByChannel(
  videos: readonly Video[],
  channels: readonly VideoChannel[],
): readonly ChannelGroup[] {
  return channels.map((channel) => ({
    channel,
    heading: channelHeading(channel),
    videos: videos.filter((video) => video.channelKey === channel.key),
  }));
}

export function videoRemovalQuestion(title: string, sightings: number): string {
  if (sightings === 0) {
    return `Remove "${title}"?`;
  }
  return sightings === 1
    ? `Remove "${title}" and its word sighting?`
    : `Remove "${title}" and its ${String(sightings)} word sightings?`;
}

export interface EnglishWeekView {
  readonly total: string;
  readonly fraction: number;
  readonly parts: string;
  readonly span: string;
  readonly note: string;
}

const SECONDS_PER_HOUR = 3600;

export function englishWeekView(week: EnglishWeek): EnglishWeekView {
  return {
    total: formatEnglishWeekTotal(week.totalSeconds, week.goalHours),
    fraction: Math.min(
      1,
      week.totalSeconds / (week.goalHours * SECONDS_PER_HOUR),
    ),
    parts: formatEnglishWeekParts(week),
    span: `This week${SEPARATOR}${formatWeekdaySpan(toLocalDate(week.weekStart), toLocalDate(week.weekEnd))}`,
    note: formatEpisodeEquivalence(week.episodeMinutes),
  };
}
