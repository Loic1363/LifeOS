import sharp, { type Sharp } from "sharp";

export interface TestPicture {
  readonly width: number;
  readonly height: number;
  readonly orientation?: number;
}

const PICTURE_COLOUR = { r: 200, g: 120, b: 40 };

function canvas(picture: TestPicture): Sharp {
  return sharp({
    create: {
      width: picture.width,
      height: picture.height,
      channels: 3,
      background: PICTURE_COLOUR,
    },
  });
}

export async function pngPicture(picture: TestPicture): Promise<Uint8Array> {
  return new Uint8Array(await canvas(picture).png().toBuffer());
}

export async function jpegPicture(picture: TestPicture): Promise<Uint8Array> {
  const drawn = canvas(picture).jpeg();
  return new Uint8Array(
    await (
      picture.orientation === undefined
        ? drawn
        : drawn.withMetadata({ orientation: picture.orientation })
    ).toBuffer(),
  );
}

export async function sizeOf(
  picture: Uint8Array,
): Promise<{ format: string; width: number; height: number }> {
  const { format, width, height } = await sharp(picture).metadata();
  return { format, width, height };
}
