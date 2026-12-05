import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  isThumbnailUrl,
  lastWatchedOn,
  thumbnailUrlOf,
} from "../../domain/learning/video.js";
import {
  type LinkRefusal,
  parseYoutubeLink,
} from "../../domain/learning/youtube-link.js";
import type {
  DescribedVideo,
  MetadataFailure,
  MetadataLog,
  VideoLookup,
  VideoMetadataSource,
  VideoMetadataSources,
} from "./video-metadata.js";
import type { VideoRepository } from "./video-repository.js";

export const METADATA_ORIGINS = ["youtube_data", "oembed", "none"] as const;
export const METADATA_GAPS = [
  "no_key",
  "key_refused",
  "quota_used_up",
  "youtube_unreachable",
  "no_duration",
  "details_withheld",
] as const;

export type MetadataOrigin = (typeof METADATA_ORIGINS)[number];
export type MetadataGap = (typeof METADATA_GAPS)[number];

export interface PreviewedVideo {
  readonly youtubeId: string;
  readonly title: string | null;
  readonly channel: string | null;
  readonly channelId: string | null;
  readonly durationSeconds: number | null;
  readonly thumbnailUrl: string;
  readonly source: MetadataOrigin;
  readonly gap: MetadataGap | null;
  readonly alreadyWatchedOn: CalendarDate | null;
}

export type VideoPreviewOutcome =
  | { readonly outcome: "preview"; readonly video: PreviewedVideo }
  | { readonly outcome: "refused"; readonly reason: LinkRefusal }
  | { readonly outcome: "unknown_video" };

export const KEYED_SERVICE = "The YouTube Data API";
export const KEYLESS_SERVICE = "YouTube oEmbed";

const GAP_OF_FAILURE: Readonly<Record<MetadataFailure, MetadataGap>> = {
  key_refused: "key_refused",
  quota_used_up: "quota_used_up",
  unreachable: "youtube_unreachable",
  unexpected_response: "youtube_unreachable",
  withheld: "details_withheld",
};

const UNKNOWN_VIDEO: VideoPreviewOutcome = { outcome: "unknown_video" };

interface Described {
  readonly video: DescribedVideo | null;
  readonly source: MetadataOrigin;
  readonly gap: MetadataGap | null;
}

function thumbnailOf(video: DescribedVideo | null, youtubeId: string): string {
  return video?.thumbnailUrl != null && isThumbnailUrl(video.thumbnailUrl)
    ? video.thumbnailUrl
    : thumbnailUrlOf(youtubeId);
}

export class PreviewVideo {
  constructor(
    private readonly sources: VideoMetadataSources,
    private readonly videos: VideoRepository,
    private readonly log: MetadataLog,
  ) {}

  async execute(link: string): Promise<VideoPreviewOutcome> {
    const parsed = parseYoutubeLink(link);
    if (!parsed.ok) {
      return { outcome: "refused", reason: parsed.reason };
    }
    const described = await this.describe(parsed.youtubeId);
    return described === null
      ? UNKNOWN_VIDEO
      : this.previewOf(parsed.youtubeId, described);
  }

  private async describe(youtubeId: string): Promise<Described | null> {
    const keyed =
      this.sources.keyed === null
        ? null
        : await this.ask(this.sources.keyed, KEYED_SERVICE, youtubeId);
    if (keyed?.kind === "unknown") {
      return null;
    }
    if (keyed?.kind === "found") {
      return {
        video: keyed.video,
        source: "youtube_data",
        gap: keyed.video.durationSeconds === null ? "no_duration" : null,
      };
    }
    const keyless = await this.ask(
      this.sources.keyless,
      KEYLESS_SERVICE,
      youtubeId,
    );
    if (keyless.kind === "unknown") {
      return null;
    }
    return keyless.kind === "found"
      ? {
          video: { ...keyless.video, durationSeconds: null },
          source: "oembed",
          gap: keyed === null ? "no_key" : GAP_OF_FAILURE[keyed.failure],
        }
      : { video: null, source: "none", gap: GAP_OF_FAILURE[keyless.failure] };
  }

  private async ask(
    source: VideoMetadataSource,
    service: string,
    youtubeId: string,
  ): Promise<VideoLookup> {
    const lookup = await source.describe(youtubeId);
    if (lookup.kind === "unavailable") {
      this.log.warn(
        `${service} gave no details of the video ${youtubeId}: ${lookup.detail}`,
      );
    }
    return lookup;
  }

  private async previewOf(
    youtubeId: string,
    { video, source, gap }: Described,
  ): Promise<VideoPreviewOutcome> {
    return {
      outcome: "preview",
      video: {
        youtubeId,
        title: video?.title ?? null,
        channel: video?.channel ?? null,
        channelId: video?.channelId ?? null,
        durationSeconds: video?.durationSeconds ?? null,
        thumbnailUrl: thumbnailOf(video, youtubeId),
        source,
        gap,
        alreadyWatchedOn: lastWatchedOn(
          await this.videos.findByYoutubeId(youtubeId),
          youtubeId,
        ),
      },
    };
  }
}
