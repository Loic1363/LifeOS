import {
  type Video,
  type VideoDetails,
  newestFirst,
  validateVideo,
  validateVideoEdit,
} from "../../domain/learning/video.js";
import {
  type VideoChannel,
  channelKeyAmong,
  channelsOf,
} from "../../domain/learning/video-channels.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { logDayOf } from "./log-day.js";
import type { VideoRepository } from "./video-repository.js";

export interface NewVideoRequest extends Omit<VideoDetails, "day"> {
  readonly day?: string | undefined;
}

export interface VideoEditRequest {
  readonly day: string;
  readonly durationSeconds: number;
}

export interface VideoOfChannel {
  readonly video: Video;
  readonly channelKey: string;
}

export interface VideoLibrary {
  readonly videos: readonly VideoOfChannel[];
  readonly channels: readonly VideoChannel[];
}

const DAY_PATH = ["day"];

export class ManageVideos {
  constructor(
    private readonly videos: VideoRepository,
    private readonly clock: Clock,
  ) {}

  async library(): Promise<VideoLibrary> {
    const videos = await this.videos.list();
    return {
      videos: newestFirst(videos).map((video) => ({
        video,
        channelKey: channelKeyAmong(video, videos),
      })),
      channels: channelsOf(videos),
    };
  }

  async find(id: number): Promise<VideoOfChannel | null> {
    const video = await this.videos.find(id);
    return video === null ? null : this.inItsChannel(video);
  }

  async add(request: NewVideoRequest): Promise<VideoOfChannel> {
    const validated = validateVideo({
      youtubeId: request.youtubeId,
      title: request.title,
      channel: request.channel,
      channelId: request.channelId,
      durationSeconds: request.durationSeconds,
      thumbnailUrl: request.thumbnailUrl,
      day: logDayOf(request.day, this.clock),
    });
    if (!validated.ok) {
      throw new InvalidInputError(validated.issues);
    }
    return this.inItsChannel(await this.videos.add(validated.value));
  }

  async update(
    id: number,
    request: VideoEditRequest,
  ): Promise<VideoOfChannel | null> {
    const validated = validateVideoEdit({
      day: requirePastOrPresentDate(request.day, this.clock, DAY_PATH),
      durationSeconds: request.durationSeconds,
    });
    if (!validated.ok) {
      throw new InvalidInputError(validated.issues);
    }
    const updated = await this.videos.update(id, validated.value);
    return updated === null ? null : this.inItsChannel(updated);
  }

  remove(id: number): Promise<boolean> {
    return this.videos.remove(id);
  }

  private async inItsChannel(video: Video): Promise<VideoOfChannel> {
    return {
      video,
      channelKey: channelKeyAmong(video, await this.videos.list()),
    };
  }
}
