import { type Validated, invalidField, valid } from "../validation/issue.js";

export const COVER_FILE_MAX_BYTES = 2_000_000;
export const COVER_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type CoverMediaType = (typeof COVER_MEDIA_TYPES)[number];

export interface CoverFile {
  readonly mediaType: CoverMediaType;
  readonly content: Uint8Array;
}

export const NOT_AN_IMAGE_MESSAGE = "must be a JPEG, PNG or WebP image";
export const COVER_TOO_LARGE_MESSAGE = "must be at most 2 MB";

const COVER_PATH = ["cover"];
const JPEG_START = [0xff, 0xd8, 0xff];
const PNG_START = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const RIFF_START = [0x52, 0x49, 0x46, 0x46];
const WEBP_MARK = [0x57, 0x45, 0x42, 0x50];
const WEBP_MARK_OFFSET = 8;

function holdsAt(
  bytes: Uint8Array,
  offset: number,
  expected: readonly number[],
): boolean {
  return expected.every((byte, index) => bytes[offset + index] === byte);
}

export function coverMediaTypeOf(bytes: Uint8Array): CoverMediaType | null {
  if (holdsAt(bytes, 0, JPEG_START)) {
    return "image/jpeg";
  }
  if (holdsAt(bytes, 0, PNG_START)) {
    return "image/png";
  }
  return holdsAt(bytes, 0, RIFF_START) &&
    holdsAt(bytes, WEBP_MARK_OFFSET, WEBP_MARK)
    ? "image/webp"
    : null;
}

export function validateCoverFile(bytes: Uint8Array): Validated<CoverFile> {
  if (bytes.length > COVER_FILE_MAX_BYTES) {
    return invalidField(COVER_PATH, COVER_TOO_LARGE_MESSAGE);
  }
  const mediaType = coverMediaTypeOf(bytes);
  return mediaType === null
    ? invalidField(COVER_PATH, NOT_AN_IMAGE_MESSAGE)
    : valid({ mediaType, content: bytes });
}
