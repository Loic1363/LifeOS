import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COVER_OUTPUT_QUALITY,
  COVER_OUTPUT_TYPE,
  CoverImageError,
  IMAGE_STILL_TOO_LARGE,
  UNREADABLE_IMAGE,
  fittedSize,
  shrinkCover,
} from "./shrink-cover";

interface DrawnImage {
  readonly width: number;
  readonly height: number;
}

function stubImage(width: number, height: number): { closed: () => boolean } {
  let closed = false;
  vi.stubGlobal("createImageBitmap", () =>
    Promise.resolve({
      width,
      height,
      close: () => {
        closed = true;
      },
    }),
  );
  return { closed: () => closed };
}

function stubCanvas(output: Blob | null): { drawn: () => DrawnImage | null } {
  let drawn: DrawnImage | null = null;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: (
      _image: unknown,
      _x: number,
      _y: number,
      width: number,
      height: number,
    ) => {
      drawn = { width, height };
    },
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    function toBlob(callback, type, quality) {
      expect(type).toBe(COVER_OUTPUT_TYPE);
      expect(quality).toBe(COVER_OUTPUT_QUALITY);
      callback(output);
    },
  );
  return { drawn: () => drawn };
}

function file(bytes: number, type: string): Blob {
  return new Blob([new Uint8Array(bytes)], { type });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fittedSize", () => {
  it("keeps an image whose longest side fits", () => {
    expect(fittedSize({ width: 800, height: 1200 }, 1200)).toEqual({
      width: 800,
      height: 1200,
    });
  });

  it("brings the longest side to the limit and keeps the proportions", () => {
    expect(fittedSize({ width: 3000, height: 4000 }, 1200)).toEqual({
      width: 900,
      height: 1200,
    });
    expect(fittedSize({ width: 4000, height: 1000 }, 1200)).toEqual({
      width: 1200,
      height: 300,
    });
  });

  it("never gives a side of zero", () => {
    expect(fittedSize({ width: 10_000, height: 2 }, 1200)).toEqual({
      width: 1200,
      height: 1,
    });
  });
});

describe("shrinkCover", () => {
  it("sends a small JPEG, PNG or WebP file as it is", async () => {
    const image = stubImage(600, 900);
    const cover = file(40_000, "image/webp");

    expect(await shrinkCover(cover)).toBe(cover);
    expect(image.closed()).toBe(true);
  });

  it("shrinks a large photo to 1200 pixels on its longest side, as JPEG", async () => {
    stubImage(3000, 4000);
    const shrunk = file(180_000, COVER_OUTPUT_TYPE);
    const canvas = stubCanvas(shrunk);

    expect(await shrinkCover(file(6_000_000, "image/jpeg"))).toBe(shrunk);
    expect(canvas.drawn()).toEqual({ width: 900, height: 1200 });
  });

  it("re-encodes a small image of another type or above two megabytes", async () => {
    stubImage(600, 900);
    const encoded = file(90_000, COVER_OUTPUT_TYPE);
    const canvas = stubCanvas(encoded);

    expect(await shrinkCover(file(40_000, "image/gif"))).toBe(encoded);
    expect(canvas.drawn()).toEqual({ width: 600, height: 900 });
    expect(await shrinkCover(file(2_500_000, "image/png"))).toBe(encoded);
  });

  it("refuses a file that is not an image", async () => {
    vi.stubGlobal("createImageBitmap", () =>
      Promise.reject(new Error("The source image could not be decoded")),
    );

    await expect(shrinkCover(file(10, "image/png"))).rejects.toThrow(
      new CoverImageError(UNREADABLE_IMAGE),
    );
  });

  it("refuses an image the browser cannot draw or encode", async () => {
    const image = stubImage(3000, 4000);
    stubCanvas(null);

    await expect(shrinkCover(file(10, "image/png"))).rejects.toThrow(
      UNREADABLE_IMAGE,
    );
    expect(image.closed()).toBe(true);
  });

  it("refuses an image still above two megabytes once shrunk", async () => {
    stubImage(3000, 4000);
    stubCanvas(file(2_000_001, COVER_OUTPUT_TYPE));

    await expect(shrinkCover(file(9_000_000, "image/png"))).rejects.toThrow(
      IMAGE_STILL_TOO_LARGE,
    );
  });
});
