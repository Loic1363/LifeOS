import {
  COVER_UPLOAD_LONGEST_SIDE_PX,
  COVER_UPLOAD_MAX_BYTES,
  COVER_UPLOAD_MEDIA_TYPES,
} from "@lifeos/contracts";
import {
  ImageFileError,
  JPEG_IMAGE_TYPE,
  SHRUNK_IMAGE_QUALITY,
  drawnImage,
  fittedSize,
  readImage,
} from "../images/shrink-image";

export {
  ImageFileError as CoverImageError,
  UNREADABLE_IMAGE,
  fittedSize,
  type ImageSize,
} from "../images/shrink-image";

export type ImageShrinker = (file: Blob) => Promise<Blob>;

export const COVER_OUTPUT_TYPE = JPEG_IMAGE_TYPE;
export const COVER_OUTPUT_QUALITY = SHRUNK_IMAGE_QUALITY;
export const COVER_FILE_TYPES = COVER_UPLOAD_MEDIA_TYPES.join(",");
export const IMAGE_STILL_TOO_LARGE =
  "The image is still above 2 MB once shrunk.";

function isUploadable(file: Blob): boolean {
  return (
    COVER_UPLOAD_MEDIA_TYPES.some((type) => type === file.type) &&
    file.size <= COVER_UPLOAD_MAX_BYTES
  );
}

export async function shrinkCover(file: Blob): Promise<Blob> {
  const image = await readImage(file);
  try {
    const original = { width: image.width, height: image.height };
    const size = fittedSize(original, COVER_UPLOAD_LONGEST_SIDE_PX);
    if (size.width === original.width && isUploadable(file)) {
      return file;
    }
    const shrunk = await drawnImage(image, size);
    if (shrunk.size > COVER_UPLOAD_MAX_BYTES) {
      throw new ImageFileError(IMAGE_STILL_TOO_LARGE);
    }
    return shrunk;
  } finally {
    image.close();
  }
}
