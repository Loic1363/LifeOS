import {
  PROFILE_PHOTO_MAX_BYTES,
  PROFILE_PHOTO_MEDIA_TYPES,
  PROFILE_PHOTO_SIDE_PX,
} from "@lifeos/contracts";
import {
  ImageFileError,
  JPEG_IMAGE_TYPE,
  PNG_IMAGE_TYPE,
  drawnImage,
  readImage,
  type ImageRegion,
  type ImageSize,
} from "../images/shrink-image";

export type PhotoSquarer = (file: Blob) => Promise<Blob>;

export const PHOTO_FILE_TYPES = PROFILE_PHOTO_MEDIA_TYPES.join(",");
export const PHOTO_STILL_TOO_LARGE =
  "The photo is still above 2 MB once shrunk.";

export function centredSquare({ width, height }: ImageSize): ImageRegion {
  const side = Math.min(width, height);
  return {
    x: Math.floor((width - side) / 2),
    y: Math.floor((height - side) / 2),
    width: side,
    height: side,
  };
}

function isUploadable(file: Blob): boolean {
  return (
    PROFILE_PHOTO_MEDIA_TYPES.some((type) => type === file.type) &&
    file.size <= PROFILE_PHOTO_MAX_BYTES
  );
}

export async function squarePhoto(file: Blob): Promise<Blob> {
  const image = await readImage(file);
  try {
    const original = { width: image.width, height: image.height };
    const region = centredSquare(original);
    const side = Math.min(region.width, PROFILE_PHOTO_SIDE_PX);
    if (
      original.width === original.height &&
      side === original.width &&
      isUploadable(file)
    ) {
      return file;
    }
    const photo = await drawnImage(
      image,
      { width: side, height: side },
      {
        region,
        type: file.type === PNG_IMAGE_TYPE ? PNG_IMAGE_TYPE : JPEG_IMAGE_TYPE,
      },
    );
    if (photo.size > PROFILE_PHOTO_MAX_BYTES) {
      throw new ImageFileError(PHOTO_STILL_TOO_LARGE, "tooLarge");
    }
    return photo;
  } finally {
    image.close();
  }
}
