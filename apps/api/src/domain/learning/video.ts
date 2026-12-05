import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import {
  VIDEO_DURATION_MAX_SECONDS,
  VIDEO_DURATION_MIN_SECONDS,
  isVideoDuration,
} from "./video-duration.js";
import { YOUTUBE_ID_PATTERN } from "./youtube-link.js";

export const VIDEO_TITLE_MAX_LENGTH = 200;
export const VIDEO_CHANNEL_MAX_LENGTH = 120;
export const VIDEO_THUMBNAIL_MAX_LENGTH = 300;
export const THUMBNAIL_HOST_URL = "https://i.ytimg.com/";
export const YOUTUBE_CHANNEL_ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

export const YOUTUBE_ID_MESSAGE = "must be the identifier of a YouTube video";
export const TITLE_MESSAGE = `must be 1 to ${String(VIDEO_TITLE_MAX_LENGTH)} characters`;
export const CHANNEL_MESSAGE = `must be 1 to ${String(VIDEO_CHANNEL_MAX_LENGTH)} characters`;
export const CHANNEL_ID_MESSAGE = "must be the identifier of a YouTube channel";
export const DURATION_MESSAGE = `must be a whole number of seconds between ${String(VIDEO_DURATION_MIN_SECONDS)} and ${String(VIDEO_DURATION_MAX_SECONDS)}`;
export const THUMBNAIL_MESSAGE = `must be an address of ${THUMBNAIL_HOST_URL}`;

export interface VideoDetails {
  readonly youtubeId: string;
  readonly title: string;
  readonly channel: string;
  readonly channelId: string | null;
  readonly durationSeconds: number;
  readonly thumbnailUrl: string;
  readonly day: CalendarDate;
}

export interface Video extends VideoDetails {
  readonly id: number;
}

export interface VideoEdit {
  readonly day: CalendarDate;
  readonly durationSeconds: number;
}

export function thumbnailUrlOf(youtubeId: string): string {
  return `${THUMBNAIL_HOST_URL}vi/${youtubeId}/mqdefault.jpg`;
}

export function isThumbnailUrl(address: string): boolean {
  return (
    address.startsWith(THUMBNAIL_HOST_URL) &&
    address.length <= VIDEO_THUMBNAIL_MAX_LENGTH &&
    !/\s/.test(address)
  );
}

function isTextOfAtMost(text: string, maximum: number): boolean {
  return text.length >= 1 && text.length <= maximum;
}

export function validateVideoEdit(
  edit: VideoEdit,
  path: readonly string[] = [],
): Validated<VideoEdit> {
  const issues = new IssueCollector();
  if (!isVideoDuration(edit.durationSeconds)) {
    issues.add([...path, "durationSeconds"], DURATION_MESSAGE);
  }
  return issues.result(() => ({
    day: edit.day,
    durationSeconds: edit.durationSeconds,
  }));
}

export function validateVideo(details: VideoDetails): Validated<VideoDetails> {
  const title = details.title.trim();
  const channel = details.channel.trim();
  const issues = new IssueCollector();
  if (!YOUTUBE_ID_PATTERN.test(details.youtubeId)) {
    issues.add(["youtubeId"], YOUTUBE_ID_MESSAGE);
  }
  if (!isTextOfAtMost(title, VIDEO_TITLE_MAX_LENGTH)) {
    issues.add(["title"], TITLE_MESSAGE);
  }
  if (!isTextOfAtMost(channel, VIDEO_CHANNEL_MAX_LENGTH)) {
    issues.add(["channel"], CHANNEL_MESSAGE);
  }
  if (
    details.channelId !== null &&
    !YOUTUBE_CHANNEL_ID_PATTERN.test(details.channelId)
  ) {
    issues.add(["channelId"], CHANNEL_ID_MESSAGE);
  }
  if (!isThumbnailUrl(details.thumbnailUrl)) {
    issues.add(["thumbnailUrl"], THUMBNAIL_MESSAGE);
  }
  if (!isVideoDuration(details.durationSeconds)) {
    issues.add(["durationSeconds"], DURATION_MESSAGE);
  }
  return issues.result(() => ({ ...details, title, channel }));
}

export function newestVideoFirst(left: Video, right: Video): number {
  return compareCalendarDates(right.day, left.day) || right.id - left.id;
}

export function newestFirst(videos: readonly Video[]): readonly Video[] {
  return [...videos].sort(newestVideoFirst);
}

export function lastWatchedOn(
  videos: readonly Video[],
  youtubeId: string,
): CalendarDate | null {
  return (
    newestFirst(videos.filter((video) => video.youtubeId === youtubeId))[0]
      ?.day ?? null
  );
}
