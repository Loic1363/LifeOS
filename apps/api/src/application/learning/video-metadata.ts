export const METADATA_FAILURES = [
  "key_refused",
  "quota_used_up",
  "unreachable",
  "unexpected_response",
  "withheld",
] as const;

export type MetadataFailure = (typeof METADATA_FAILURES)[number];

export interface DescribedVideo {
  readonly title: string;
  readonly channel: string;
  readonly channelId: string | null;
  readonly durationSeconds: number | null;
  readonly thumbnailUrl: string | null;
}

export type VideoLookup =
  | { readonly kind: "found"; readonly video: DescribedVideo }
  | { readonly kind: "unknown" }
  | {
      readonly kind: "unavailable";
      readonly failure: MetadataFailure;
      readonly detail: string;
    };

export interface VideoMetadataSource {
  describe(youtubeId: string): Promise<VideoLookup>;
}

export interface VideoMetadataSources {
  readonly keyed: VideoMetadataSource | null;
  readonly keyless: VideoMetadataSource;
}

export interface MetadataLog {
  warn(message: string): void;
}

export function found(video: DescribedVideo): VideoLookup {
  return { kind: "found", video };
}

export function unavailable(
  failure: MetadataFailure,
  detail: string,
): VideoLookup {
  return { kind: "unavailable", failure, detail };
}

export const UNKNOWN_VIDEO: VideoLookup = { kind: "unknown" };

export const VIDEO_METADATA_SOURCES = Symbol("VideoMetadataSources");
export const METADATA_LOG = Symbol("MetadataLog");
