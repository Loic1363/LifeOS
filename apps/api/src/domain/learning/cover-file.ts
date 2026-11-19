import {
  NOT_A_PICTURE_MESSAGE,
  PICTURE_FILE_MAX_BYTES,
  PICTURE_MEDIA_TYPES,
  PICTURE_TOO_LARGE_MESSAGE,
  type PictureFile,
  type PictureMediaType,
  pictureMediaTypeOf,
  validatePictureFile,
} from "../pictures/picture-file.js";
import type { Validated } from "../validation/issue.js";

export const COVER_FILE_MAX_BYTES = PICTURE_FILE_MAX_BYTES;
export const COVER_MEDIA_TYPES = PICTURE_MEDIA_TYPES;

export type CoverMediaType = PictureMediaType;

export type CoverFile = PictureFile;

export const NOT_AN_IMAGE_MESSAGE = NOT_A_PICTURE_MESSAGE;
export const COVER_TOO_LARGE_MESSAGE = PICTURE_TOO_LARGE_MESSAGE;

const COVER_PATH = ["cover"];

export function coverMediaTypeOf(bytes: Uint8Array): CoverMediaType | null {
  return pictureMediaTypeOf(bytes);
}

export function validateCoverFile(bytes: Uint8Array): Validated<CoverFile> {
  return validatePictureFile(bytes, COVER_PATH);
}
