import sharp from "sharp";
import type { Thumbnailer } from "../../application/files/thumbnails.js";

export const THUMBNAIL_SIDE_PX = 320;
export const THUMBNAIL_QUALITY = 75;
export const THUMBNAILS_AT_ONCE = 2;

export class SharpThumbnailer implements Thumbnailer {
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  private async turn(): Promise<void> {
    if (this.running >= THUMBNAILS_AT_ONCE) {
      await new Promise<void>((resolve) => {
        this.waiting.push(resolve);
      });
    }
    this.running += 1;
  }

  private done(): void {
    this.running -= 1;
    this.waiting.shift()?.();
  }

  private async draw(picture: Uint8Array): Promise<Uint8Array | null> {
    try {
      const thumbnail = await sharp(picture, { failOn: "error" })
        .rotate()
        .resize({
          width: THUMBNAIL_SIDE_PX,
          height: THUMBNAIL_SIDE_PX,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: THUMBNAIL_QUALITY })
        .toBuffer();
      return new Uint8Array(thumbnail);
    } catch {
      return null;
    }
  }

  async render(read: () => Promise<Uint8Array>): Promise<Uint8Array | null> {
    await this.turn();
    try {
      return await this.draw(await read());
    } finally {
      this.done();
    }
  }
}
