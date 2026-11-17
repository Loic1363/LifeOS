import { vi } from "vitest";

export interface FillCall {
  readonly kind: "fill";
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly composite: string;
}

export interface ImageCall {
  readonly kind: "image";
  readonly source: unknown;
  readonly box: readonly number[];
  readonly smoothing: boolean;
}

export interface PutCall {
  readonly kind: "put";
}

export type PaintCall = FillCall | ImageCall | PutCall;

const CHANNELS_PER_PIXEL = 4;

export class FakeContext {
  readonly canvas: HTMLCanvasElement;
  fillStyle = "";
  imageSmoothingEnabled = true;
  globalCompositeOperation = "source-over";
  calls: PaintCall[] = [];
  pictureChannel = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  clearRect(): void {
    this.calls = [];
  }

  fillRect(x: number, y: number, width: number, height: number): void {
    this.calls.push({
      kind: "fill",
      x,
      y,
      width,
      height,
      color: this.fillStyle,
      composite: this.globalCompositeOperation,
    });
  }

  drawImage(source: unknown, ...box: number[]): void {
    this.calls.push({
      kind: "image",
      source,
      box,
      smoothing: this.imageSmoothingEnabled,
    });
  }

  getImageData(
    _x: number,
    _y: number,
    width: number,
    height: number,
  ): { data: Uint8ClampedArray; width: number; height: number } {
    return {
      data: new Uint8ClampedArray(width * height * CHANNELS_PER_PIXEL).fill(
        this.pictureChannel,
      ),
      width,
      height,
    };
  }

  putImageData(): void {
    this.calls.push({ kind: "put" });
  }

  fills(): readonly FillCall[] {
    return this.calls.filter((call) => call.kind === "fill");
  }

  images(): readonly ImageCall[] {
    return this.calls.filter((call) => call.kind === "image");
  }

  pixels(scale: number): ReadonlyMap<string, string> {
    const painted = new Map<string, string>();
    for (const fill of this.fills()) {
      painted.set(
        `${String(fill.x / scale)},${String(fill.y / scale)}`,
        fill.color,
      );
    }
    return painted;
  }
}

export interface FakeCanvases {
  contextOf(canvas: HTMLCanvasElement): FakeContext;
  scratchContexts(): readonly FakeContext[];
}

export function installFakeCanvases(): FakeCanvases {
  const contexts = new Map<HTMLCanvasElement, FakeContext>();
  const contextOf = (canvas: HTMLCanvasElement): FakeContext => {
    const known = contexts.get(canvas);
    if (known !== undefined) {
      return known;
    }
    const created = new FakeContext(canvas);
    contexts.set(canvas, created);
    return created;
  };
  const getContext = function (this: HTMLCanvasElement): unknown {
    return contextOf(this);
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    getContext as HTMLCanvasElement["getContext"],
  );
  return {
    contextOf,
    scratchContexts: () =>
      [...contexts.entries()]
        .filter(([canvas]) => !canvas.isConnected)
        .map(([, context]) => context),
  };
}

export interface FakeImageFile {
  readonly width: number;
  readonly height: number;
}

export function installFakeImages(
  files: Readonly<Record<string, FakeImageFile>>,
): void {
  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 0;
    naturalHeight = 0;
    private address = "";

    get src(): string {
      return this.address;
    }

    set src(address: string) {
      this.address = address;
      const file = files[address];
      queueMicrotask(() => {
        if (file === undefined) {
          this.onerror?.();
          return;
        }
        this.naturalWidth = file.width;
        this.naturalHeight = file.height;
        this.onload?.();
      });
    }
  }
  vi.stubGlobal("Image", FakeImage);
}
