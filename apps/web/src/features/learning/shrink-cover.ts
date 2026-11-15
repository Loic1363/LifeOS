import {
  COVER_UPLOAD_LONGEST_SIDE_PX,
  COVER_UPLOAD_MAX_BYTES,
  COVER_UPLOAD_MEDIA_TYPES,
} from "@lifeos/contracts";

export type ImageShrinker = (file: Blob) => Promise<Blob>;

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export const COVER_OUTPUT_TYPE = "image/jpeg";
export const COVER_OUTPUT_QUALITY = 0.85;
export const COVER_FILE_TYPES = COVER_UPLOAD_MEDIA_TYPES.join(",");
export const UNREADABLE_IMAGE = "This file is not an image that can be read.";
export const IMAGE_STILL_TOO_LARGE =
  "The image is still above 2 MB once shrunk.";

export class CoverImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CoverImageError";
  }
}

export function fittedSize(size: ImageSize, longestSide: number): ImageSize {
  const longest = Math.max(size.width, size.height);
  if (longest <= longestSide) {
    return size;
  }
  const scale = longestSide / longest;
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

function isUploadable(file: Blob): boolean {
  return (
    COVER_UPLOAD_MEDIA_TYPES.some((type) => type === file.type) &&
    file.size <= COVER_UPLOAD_MAX_BYTES
  );
}

function drawnAt(image: ImageBitmap, size: ImageSize): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (context === null) {
    return Promise.reject(new CoverImageError(UNREADABLE_IMAGE));
  }
  context.drawImage(image, 0, 0, size.width, size.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new CoverImageError(UNREADABLE_IMAGE));
        } else {
          resolve(blob);
        }
      },
      COVER_OUTPUT_TYPE,
      COVER_OUTPUT_QUALITY,
    );
  });
}

async function readImage(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new CoverImageError(UNREADABLE_IMAGE);
  }
}

export async function shrinkCover(file: Blob): Promise<Blob> {
  const image = await readImage(file);
  try {
    const original = { width: image.width, height: image.height };
    const size = fittedSize(original, COVER_UPLOAD_LONGEST_SIDE_PX);
    if (size.width === original.width && isUploadable(file)) {
      return file;
    }
    const shrunk = await drawnAt(image, size);
    if (shrunk.size > COVER_UPLOAD_MAX_BYTES) {
      throw new CoverImageError(IMAGE_STILL_TOO_LARGE);
    }
    return shrunk;
  } finally {
    image.close();
  }
}
