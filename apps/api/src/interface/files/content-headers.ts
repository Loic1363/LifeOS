import type { FileEntry } from "../../application/files/file-entry.js";
import {
  PDF_MEDIA_TYPE,
  UNKNOWN_MEDIA_TYPE,
  isShownInline,
} from "../../domain/files/file-kind.js";

export const CONTENT_CACHE_CONTROL = "private, no-cache";
export const THUMBNAIL_CACHE_CONTROL = "private, max-age=31536000, immutable";
export const THUMBNAIL_MEDIA_TYPE = "image/webp";
export const INLINE_CONTENT_SECURITY_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; sandbox";

const UNSAFE_IN_QUOTED_NAME = /[^\x20-\x7e]|["\\]/g;
const UNESCAPED_BY_ENCODE = /['()*]/g;

function percentEncoded(character: string): string {
  return `%${character.charCodeAt(0).toString(16).toUpperCase()}`;
}

export function entityTagOf(file: FileEntry): string {
  return `"${String(file.size ?? 0)}-${String(file.modifiedAt.getTime())}"`;
}

export function isSentInline(file: FileEntry, download: boolean): boolean {
  return !download && isShownInline(file.kind);
}

export function contentDispositionOf(name: string, inline: boolean): string {
  const fallback = name.replace(UNSAFE_IN_QUOTED_NAME, "_");
  const encoded = encodeURIComponent(name).replace(
    UNESCAPED_BY_ENCODE,
    percentEncoded,
  );
  return `${inline ? "inline" : "attachment"}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

export function contentSecurityPolicyOf(file: FileEntry): string | null {
  return file.mediaType === PDF_MEDIA_TYPE
    ? null
    : INLINE_CONTENT_SECURITY_POLICY;
}

export function contentTypeOf(file: FileEntry, inline: boolean): string {
  return inline ? (file.mediaType ?? UNKNOWN_MEDIA_TYPE) : UNKNOWN_MEDIA_TYPE;
}

export function honoursRange(
  ifRange: string | undefined,
  file: FileEntry,
): boolean {
  return (
    ifRange === undefined ||
    ifRange === entityTagOf(file) ||
    ifRange === file.modifiedAt.toUTCString()
  );
}
