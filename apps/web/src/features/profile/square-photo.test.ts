import { afterEach, describe, expect, it, vi } from "vitest";
import { ImageFileError, UNREADABLE_IMAGE } from "../images/shrink-image";
import {
  PHOTO_FILE_TYPES,
  PHOTO_STILL_TOO_LARGE,
  centredSquare,
  squarePhoto,
} from "./square-photo";

interface Drawing {
  readonly source: readonly number[];
  readonly target: readonly number[];
  readonly canvas: readonly [number, number];
  readonly type: string | undefined;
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

function stubCanvas(output: Blob | null): { drawing: () => Drawing | null } {
  let drawing: Drawing | null = null;
  let box: number[] = [];
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: (_image: unknown, ...numbers: number[]) => {
      box = numbers;
    },
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    function toBlob(this: HTMLCanvasElement, callback, type) {
      drawing = {
        source: box.slice(0, 4),
        target: box.slice(4),
        canvas: [this.width, this.height],
        type,
      };
      callback(output);
    },
  );
  return { drawing: () => drawing };
}

function file(bytes: number, type: string): Blob {
  return new Blob([new Uint8Array(bytes)], { type });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("centredSquare", () => {
  it("is the largest square in the middle of the picture", () => {
    expect(centredSquare({ width: 4000, height: 3000 })).toEqual({
      x: 500,
      y: 0,
      width: 3000,
      height: 3000,
    });
    expect(centredSquare({ width: 600, height: 1001 })).toEqual({
      x: 0,
      y: 200,
      width: 600,
      height: 600,
    });
    expect(centredSquare({ width: 512, height: 512 })).toEqual({
      x: 0,
      y: 0,
      width: 512,
      height: 512,
    });
  });
});

describe("squarePhoto", () => {
  it("crops a landscape photo to its centre and shrinks it to 512 pixels, as a JPEG", async () => {
    const image = stubImage(4000, 3000);
    const shrunk = file(90_000, "image/jpeg");
    const canvas = stubCanvas(shrunk);

    await expect(squarePhoto(file(5_000_000, "image/jpeg"))).resolves.toBe(
      shrunk,
    );
    expect(canvas.drawing()).toEqual({
      source: [500, 0, 3000, 3000],
      target: [0, 0, 512, 512],
      canvas: [512, 512],
      type: "image/jpeg",
    });
    expect(image.closed()).toBe(true);
  });

  it("crops a small portrait photo without enlarging it", async () => {
    stubImage(300, 420);
    const canvas = stubCanvas(file(20_000, "image/jpeg"));

    await squarePhoto(file(40_000, "image/webp"));

    expect(canvas.drawing()?.source).toEqual([0, 60, 300, 300]);
    expect(canvas.drawing()?.canvas).toEqual([300, 300]);
  });

  it("keeps a PNG a PNG, so that its transparency stays", async () => {
    stubImage(1024, 1024);
    const canvas = stubCanvas(file(200_000, "image/png"));

    await squarePhoto(file(900_000, "image/png"));

    expect(canvas.drawing()?.type).toBe("image/png");
    expect(canvas.drawing()?.canvas).toEqual([512, 512]);
  });

  it("sends a square photo that already fits as it is", async () => {
    stubImage(512, 512);
    const canvas = stubCanvas(file(1, "image/jpeg"));
    const original = file(80_000, "image/webp");

    await expect(squarePhoto(original)).resolves.toBe(original);
    expect(canvas.drawing()).toBeNull();
  });

  it("draws a square photo that fits again when its type cannot be sent", async () => {
    stubImage(400, 400);
    const canvas = stubCanvas(file(30_000, "image/jpeg"));

    await squarePhoto(file(30_000, "image/gif"));

    expect(canvas.drawing()?.canvas).toEqual([400, 400]);
  });

  it("refuses a file that is not a picture, and a photo still above 2 MB once shrunk", async () => {
    vi.stubGlobal("createImageBitmap", () =>
      Promise.reject(new Error("not a picture")),
    );
    await expect(squarePhoto(file(10, "text/plain"))).rejects.toThrow(
      UNREADABLE_IMAGE,
    );

    const image = stubImage(4000, 4000);
    stubCanvas(file(2_000_001, "image/png"));
    const refusal = squarePhoto(file(9_000_000, "image/png"));
    await expect(refusal).rejects.toBeInstanceOf(ImageFileError);
    await expect(refusal).rejects.toThrow(PHOTO_STILL_TOO_LARGE);
    expect(image.closed()).toBe(true);
  });

  it("offers the three picture types to the file chooser", () => {
    expect(PHOTO_FILE_TYPES).toBe("image/jpeg,image/png,image/webp");
  });
});
