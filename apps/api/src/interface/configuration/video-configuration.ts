export interface VideoConfiguration {
  readonly youtubeApiKey: string | null;
}

export const VIDEO_CONFIGURATION = Symbol("VideoConfiguration");

export const YOUTUBE_API_KEY_VARIABLE = "YOUTUBE_API_KEY";
export const YOUTUBE_API_KEY_MAX_LENGTH = 120;

const PRINTABLE_WITHOUT_SPACES = /^[\x21-\x7E]+$/;

type Environment = Readonly<Record<string, string | undefined>>;

export function loadVideoConfiguration(
  environment: Environment,
): VideoConfiguration {
  const youtubeApiKey = environment[YOUTUBE_API_KEY_VARIABLE]?.trim() ?? "";
  if (youtubeApiKey === "") {
    return { youtubeApiKey: null };
  }
  if (
    youtubeApiKey.length > YOUTUBE_API_KEY_MAX_LENGTH ||
    !PRINTABLE_WITHOUT_SPACES.test(youtubeApiKey)
  ) {
    throw new Error(
      `${YOUTUBE_API_KEY_VARIABLE} must be at most ${String(YOUTUBE_API_KEY_MAX_LENGTH)} plain characters, without spaces`,
    );
  }
  return { youtubeApiKey };
}
