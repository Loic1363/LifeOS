export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export interface ImageRegion extends ImageSize {
  readonly x: number;
  readonly y: number;
}

export const JPEG_IMAGE_TYPE = "image/jpeg";
export const PNG_IMAGE_TYPE = "image/png";
export const SHRUNK_IMAGE_QUALITY = 0.85;
export const UNREADABLE_IMAGE = "This file is not an image that can be read.";

export type ImageProblem = "unreadable" | "tooLarge";

export class ImageFileError extends Error {
  readonly problem: ImageProblem;

  constructor(message: string, problem: ImageProblem = "unreadable") {
    super(message);
    this.name = "ImageFileError";
    this.problem = problem;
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

export async function readImage(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new ImageFileError(UNREADABLE_IMAGE);
  }
}

export interface DrawnImageOptions {
  readonly region?: ImageRegion;
  readonly type?: string;
}

export function drawnImage(
  image: ImageBitmap,
  size: ImageSize,
  { region, type = JPEG_IMAGE_TYPE }: DrawnImageOptions = {},
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (context === null) {
    return Promise.reject(new ImageFileError(UNREADABLE_IMAGE));
  }
  if (region === undefined) {
    context.drawImage(image, 0, 0, size.width, size.height);
  } else {
    context.drawImage(
      image,
      region.x,
      region.y,
      region.width,
      region.height,
      0,
      0,
      size.width,
      size.height,
    );
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new ImageFileError(UNREADABLE_IMAGE));
        } else {
          resolve(blob);
        }
      },
      type,
      SHRUNK_IMAGE_QUALITY,
    );
  });
}
