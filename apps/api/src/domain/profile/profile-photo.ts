import {
  PICTURE_FILE_MAX_BYTES,
  PICTURE_MEDIA_TYPES,
  type PictureFile,
  validatePictureFile,
} from "../pictures/picture-file.js";
import type { Validated } from "../validation/issue.js";

export const PROFILE_PHOTO_MAX_BYTES = PICTURE_FILE_MAX_BYTES;
export const PROFILE_PHOTO_MEDIA_TYPES = PICTURE_MEDIA_TYPES;

export type ProfilePhotoFile = PictureFile;

const PHOTO_PATH = ["photo"];

export function validateProfilePhoto(
  bytes: Uint8Array,
): Validated<ProfilePhotoFile> {
  return validatePictureFile(bytes, PHOTO_PATH);
}
