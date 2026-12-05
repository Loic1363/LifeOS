export const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
export const YOUTUBE_WATCH_URL = "https://www.youtube.com/watch";

export const LINK_REFUSALS = [
  "not_a_link",
  "another_site",
  "youtube_music",
  "not_a_video",
] as const;

export type LinkRefusal = (typeof LINK_REFUSALS)[number];

export type ParsedLink =
  | { readonly ok: true; readonly youtubeId: string }
  | { readonly ok: false; readonly reason: LinkRefusal };

const VIDEO_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com"];
const SHORT_LINK_HOSTS = ["youtu.be"];
const MUSIC_HOST = "music.youtube.com";
const WATCH_PATH = "/watch";
const SHORTS_PATH = /^\/shorts\/([^/]+)\/?$/;
const SHORT_LINK_PATH = /^\/([^/]+)\/?$/;
const WITH_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
const WEB_SCHEMES = ["http:", "https:"];
const DEFAULT_SCHEME = "https://";

function refused(reason: LinkRefusal): ParsedLink {
  return { ok: false, reason };
}

function videoOf(candidate: string | null | undefined): ParsedLink {
  return candidate != null && YOUTUBE_ID_PATTERN.test(candidate)
    ? { ok: true, youtubeId: candidate }
    : refused("not_a_video");
}

function addressOf(text: string): URL | null {
  const trimmed = text.trim();
  if (trimmed === "" || /\s/.test(trimmed)) {
    return null;
  }
  try {
    const address = new URL(
      WITH_SCHEME.test(trimmed) ? trimmed : `${DEFAULT_SCHEME}${trimmed}`,
    );
    return WEB_SCHEMES.includes(address.protocol) &&
      address.hostname.includes(".")
      ? address
      : null;
  } catch {
    return null;
  }
}

export function parseYoutubeLink(text: string): ParsedLink {
  const address = addressOf(text);
  if (address === null) {
    return refused("not_a_link");
  }
  const host = address.hostname.toLowerCase();
  if (host === MUSIC_HOST) {
    return refused("youtube_music");
  }
  if (SHORT_LINK_HOSTS.includes(host)) {
    return videoOf(SHORT_LINK_PATH.exec(address.pathname)?.[1]);
  }
  if (!VIDEO_HOSTS.includes(host)) {
    return refused("another_site");
  }
  if (address.pathname === WATCH_PATH) {
    return videoOf(address.searchParams.get("v"));
  }
  return videoOf(SHORTS_PATH.exec(address.pathname)?.[1]);
}

export function watchUrlOf(youtubeId: string): string {
  return `${YOUTUBE_WATCH_URL}?v=${youtubeId}`;
}
