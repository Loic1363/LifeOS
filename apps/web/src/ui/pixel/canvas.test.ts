import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  defaultTheme,
  pixelColorNames,
  themeRegistry,
  toCustomProperties,
} from "../../style";
import {
  type FakeCanvases,
  installFakeCanvases,
} from "../../../test/fake-canvas";
import { type PixelPalette, fadeToGrey, paintPlan } from "./canvas";
import { PIXEL_COLORS, PixelGrid } from "./grid";
import type { ImageLayer } from "./plan";

let canvases: FakeCanvases;
let canvas: HTMLCanvasElement;
const palette: PixelPalette = defaultTheme.color.pixel;

beforeEach(() => {
  canvases = installFakeCanvases();
  canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  document.body.append(canvas);
});

afterEach(() => {
  canvas.remove();
  vi.restoreAllMocks();
});

const context = (): CanvasRenderingContext2D => {
  const found = canvas.getContext("2d");
  if (found === null) {
    throw new Error("no context");
  }
  return found;
};

const image = (width: number, height: number): HTMLImageElement =>
  ({ naturalWidth: width, naturalHeight: height }) as HTMLImageElement;

const LAYER: ImageLayer = {
  kind: "image",
  url: "/files/character/stage-4.png",
  x: 8,
  width: 48,
  height: 48,
  cells: 8,
  cell: 3,
  faded: false,
  flat: null,
};

describe("the palette", () => {
  it("is one theme colour per pixel colour, in every registered theme", () => {
    expect([...pixelColorNames]).toEqual([...PIXEL_COLORS]);
    for (const theme of themeRegistry.themes) {
      const tokens = toCustomProperties(theme);
      expect(Object.keys(theme.color.pixel)).toEqual([...PIXEL_COLORS]);
      for (const color of PIXEL_COLORS) {
        expect(tokens[`--color-pixel-${color}`], color).toBe(
          theme.color.pixel[color],
        );
      }
    }
  });

  it("keeps the colours the drawings had before themes existed", () => {
    expect(palette.ink).toBe(defaultTheme.color.illustration.detail);
    expect(palette.mist).toBe(defaultTheme.color.illustration.mist);
    expect(palette.paper).toBe(defaultTheme.color.surface.raised);
    expect(palette.sleep).toBe(defaultTheme.color.area.sleep.accent);
    expect(palette.drinks).toBe(defaultTheme.color.area.drinks.accent);
  });
});

describe("paintPlan", () => {
  it("fills one square of the scale per pixel, in the token color", () => {
    const grid = new PixelGrid(2, 2).set(0, 0, "ink").set(1, 1, "sleep");
    paintPlan(
      context(),
      { width: 2, height: 2, layers: [{ kind: "grid", grid, x: 1 }] },
      4,
      palette,
      new Map(),
    );
    const painted = canvases.contextOf(canvas);
    expect(painted.fills()).toEqual([
      expect.objectContaining({
        x: 4,
        y: 0,
        width: 4,
        height: 4,
        color: palette.ink,
      }),
      expect.objectContaining({
        x: 8,
        y: 4,
        width: 4,
        height: 4,
        color: palette.sleep,
      }),
    ]);
    expect(painted.imageSmoothingEnabled).toBe(false);
  });

  it("clears the canvas and draws nothing while there is no plan", () => {
    const painted = canvases.contextOf(canvas);
    painted.fillRect(0, 0, 1, 1);
    paintPlan(context(), null, 4, palette, new Map());
    expect(painted.calls).toEqual([]);
  });

  it("draws the asked cell of a drawn sheet at the scale, unsmoothed", () => {
    const sheet = image(384, 48);
    paintPlan(
      context(),
      { width: 64, height: 48, layers: [LAYER] },
      2,
      palette,
      new Map([[LAYER.url, sheet]]),
    );
    expect(canvases.contextOf(canvas).images()).toEqual([
      {
        kind: "image",
        source: sheet,
        box: [144, 0, 48, 48, 16, 0, 96, 96],
        smoothing: false,
      },
    ]);
  });

  it("draws a picture without a stated size whole", () => {
    const vector = image(0, 0);
    paintPlan(
      context(),
      {
        width: 48,
        height: 48,
        layers: [{ ...LAYER, x: 0, cells: 1, cell: 0 }],
      },
      2,
      palette,
      new Map([[LAYER.url, vector]]),
    );
    expect(canvases.contextOf(canvas).images()[0]?.box).toEqual([0, 0, 96, 96]);
  });

  it("skips a picture that is not loaded", () => {
    paintPlan(
      context(),
      { width: 48, height: 48, layers: [LAYER] },
      2,
      palette,
      new Map(),
    );
    expect(canvases.contextOf(canvas).calls).toEqual([]);
  });

  it("paints a drawn outline in one flat grey", () => {
    paintPlan(
      context(),
      { width: 48, height: 48, layers: [{ ...LAYER, x: 0, flat: "tone" }] },
      1,
      palette,
      new Map([[LAYER.url, image(384, 48)]]),
    );
    const [scratch] = canvases.scratchContexts();
    expect(scratch?.fills()).toEqual([
      expect.objectContaining({
        color: palette.tone,
        composite: "source-in",
        width: 48,
        height: 48,
      }),
    ]);
    expect(canvases.contextOf(canvas).images()).toEqual([
      expect.objectContaining({ source: scratch?.canvas, box: [0, 0] }),
    ]);
  });

  it("fades a drawn badge part to grey when it is locked", () => {
    paintPlan(
      context(),
      {
        width: 32,
        height: 32,
        layers: [
          {
            ...LAYER,
            x: 0,
            width: 32,
            height: 32,
            cells: 1,
            cell: 0,
            faded: true,
          },
        ],
      },
      2,
      palette,
      new Map([[LAYER.url, image(32, 32)]]),
    );
    const scratch = canvases
      .scratchContexts()
      .find((one) => one.canvas.width === 64);
    expect(scratch?.calls.map((call) => call.kind)).toEqual(["image", "put"]);
  });
});

describe("fadeToGrey", () => {
  it("maps black to the darkest grey, white to the lightest, by lightness", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255, 10, 20, 30, 0,
    ]);
    fadeToGrey(pixels, [184, 184, 184], [255, 255, 255]);
    expect([...pixels.slice(0, 4)]).toEqual([184, 184, 184, 255]);
    expect([...pixels.slice(4, 8)]).toEqual([255, 255, 255, 255]);
    expect([...pixels.slice(8, 12)]).toEqual([205, 205, 205, 255]);
    expect([...pixels.slice(12, 16)]).toEqual([10, 20, 30, 0]);
  });
});
