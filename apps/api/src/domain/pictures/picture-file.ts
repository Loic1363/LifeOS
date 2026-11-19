import { type Validated, invalidField, valid } from "../validation/issue.js";

export const PICTURE_FILE_MAX_BYTES = 2_000_000;
export const PICTURE_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type PictureMediaType = (typeof PICTURE_MEDIA_TYPES)[number];

export interface PictureFile {
  readonly mediaType: PictureMediaType;
  readonly content: Uint8Array;
}

export const NOT_A_PICTURE_MESSAGE = "must be a JPEG, PNG or WebP image";
export const PICTURE_TOO_LARGE_MESSAGE = "must be at most 2 MB";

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

export function pictureMediaTypeOf(bytes: Uint8Array): PictureMediaType | null {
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

export function validatePictureFile(
  bytes: Uint8Array,
  path: readonly string[],
): Validated<PictureFile> {
  if (bytes.length > PICTURE_FILE_MAX_BYTES) {
    return invalidField(path, PICTURE_TOO_LARGE_MESSAGE);
  }
  const mediaType = pictureMediaTypeOf(bytes);
  return mediaType === null
    ? invalidField(path, NOT_A_PICTURE_MESSAGE)
    : valid({ mediaType, content: bytes });
}
