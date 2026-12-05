import type { CalendarDate } from "../calendar/calendar-date.js";
import { type Video, newestFirst } from "./video.js";

export interface VideoChannel {
  readonly key: string;
  readonly name: string;
  readonly videoCount: number;
  readonly totalSeconds: number;
  readonly lastWatchedOn: CalendarDate;
}

const ID_KEY_PREFIX = "id:";
const NAME_KEY_PREFIX = "name:";
const SPACES = /\s+/g;

export function normalizeChannelName(name: string): string {
  return name.trim().replace(SPACES, " ").toLocaleLowerCase("en");
}

function keyOfId(channelId: string): string {
  return `${ID_KEY_PREFIX}${channelId}`;
}

function keyOfName(name: string): string {
  return `${NAME_KEY_PREFIX}${normalizeChannelName(name)}`;
}

function identifiedChannelsByName(
  newest: readonly Video[],
): ReadonlyMap<string, string> {
  const keys = new Map<string, string>();
  for (const video of newest) {
    const name = normalizeChannelName(video.channel);
    if (video.channelId !== null && !keys.has(name)) {
      keys.set(name, keyOfId(video.channelId));
    }
  }
  return keys;
}

export function channelKeysOf(
  videos: readonly Video[],
): ReadonlyMap<number, string> {
  const newest = newestFirst(videos);
  const identified = identifiedChannelsByName(newest);
  return new Map(
    newest.map((video) => [
      video.id,
      video.channelId === null
        ? (identified.get(normalizeChannelName(video.channel)) ??
          keyOfName(video.channel))
        : keyOfId(video.channelId),
    ]),
  );
}

export function channelKeyAmong(
  video: Video,
  videos: readonly Video[],
): string {
  const everyVideo = videos.some((other) => other.id === video.id)
    ? videos
    : [...videos, video];
  return channelKeysOf(everyVideo).get(video.id) ?? keyOfName(video.channel);
}

export function channelsOf(videos: readonly Video[]): readonly VideoChannel[] {
  const keys = channelKeysOf(videos);
  const channels = new Map<string, VideoChannel>();
  for (const video of newestFirst(videos)) {
    const key = keys.get(video.id) ?? keyOfName(video.channel);
    const known = channels.get(key);
    channels.set(
      key,
      known === undefined
        ? {
            key,
            name: video.channel,
            videoCount: 1,
            totalSeconds: video.durationSeconds,
            lastWatchedOn: video.day,
          }
        : {
            ...known,
            videoCount: known.videoCount + 1,
            totalSeconds: known.totalSeconds + video.durationSeconds,
          },
    );
  }
  return [...channels.values()];
}
