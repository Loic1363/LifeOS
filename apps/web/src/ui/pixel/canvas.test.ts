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
import {
  type PixelPalette,
  type PixelPalettes,
  fadeToGrey,
  paintPlan,
} from "./canvas";
import { PIXEL_COLORS, PixelGrid } from "./grid";
import type { ImageLayer } from "./plan";

let canvases: FakeCanvases;
let canvas: HTMLCanvasElement;
const palette: PixelPalette = defaultTheme.color.pixel;
const palettes: PixelPalettes = { scene: palette, figure: palette, rim: null };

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
      {
        width: 2,
        height: 2,
        layers: [{ kind: "grid", grid, x: 1, palette: "scene", rimmed: false }],
      },
      4,
      palettes,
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

  it("paints a character layer with the character palette, the rest with the palette of the theme", () => {
    const dark = themeRegistry.resolve("default-dark");
    const scene = new PixelGrid(2, 1).set(0, 0, "ink");
    const figure = new PixelGrid(2, 1).set(1, 0, "ink");
    paintPlan(
      context(),
      {
        width: 2,
        height: 1,
        layers: [
          { kind: "grid", grid: scene, x: 0, palette: "scene", rimmed: false },
          { kind: "grid", grid: figure, x: 0, palette: "figure", rimmed: true },
        ],
      },
      1,
      { scene: dark.color.pixel, figure: dark.color.pixelFigure, rim: null },
      new Map(),
    );

    expect(
      canvases
        .contextOf(canvas)
        .fills()
        .map((fill) => [fill.x, fill.color]),
    ).toEqual([
      [0, dark.color.pixel.ink],
      [1, dark.color.pixelFigure.ink],
    ]);
    expect(dark.color.pixelFigure.ink).not.toBe(dark.color.pixel.ink);
  });

  it("draws a rim of one cell around a rimmed layer, under it and inside the grid", () => {
    const grid = new PixelGrid(3, 3).set(1, 1, "paper").set(0, 0, "ink");
    const rim = defaultTheme.color.area.sleep.accent;
    paintPlan(
      context(),
      {
        width: 3,
        height: 3,
        layers: [{ kind: "grid", grid, x: 0, palette: "figure", rimmed: true }],
      },
      1,
      { scene: palette, figure: palette, rim },
      new Map(),
    );
    const pixels = canvases.contextOf(canvas).pixels(1);

    expect(pixels.get("1,1")).toBe(palette.paper);
    expect(pixels.get("0,0")).toBe(palette.ink);
    const around = ["1,0", "2,0", "0,1", "2,1", "0,2", "1,2", "2,2"];
    expect(around.map((cell) => pixels.get(cell))).toEqual(
      around.map(() => rim),
    );
    expect([...pixels.keys()].sort()).toEqual(["0,0", "1,1", ...around].sort());
  });

  it("draws no rim for a layer that is not rimmed", () => {
    const grid = new PixelGrid(3, 3).set(1, 1, "paper");
    paintPlan(
      context(),
      {
        width: 3,
        height: 3,
        layers: [
          { kind: "grid", grid, x: 0, palette: "figure", rimmed: false },
        ],
      },
      1,
      {
        scene: palette,
        figure: palette,
        rim: defaultTheme.color.area.sleep.accent,
      },
      new Map(),
    );

    expect(canvases.contextOf(canvas).fills()).toHaveLength(1);
  });

  it("clears the canvas and draws nothing while there is no plan", () => {
    const painted = canvases.contextOf(canvas);
    painted.fillRect(0, 0, 1, 1);
    paintPlan(context(), null, 4, palettes, new Map());
    expect(painted.calls).toEqual([]);
  });

  it("draws the asked cell of a drawn sheet at the scale, unsmoothed", () => {
    const sheet = image(384, 48);
    paintPlan(
      context(),
      { width: 64, height: 48, layers: [LAYER] },
      2,
      palettes,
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
      palettes,
      new Map([[LAYER.url, vector]]),
    );
    expect(canvases.contextOf(canvas).images()[0]?.box).toEqual([0, 0, 96, 96]);
  });

  it("skips a picture that is not loaded", () => {
    paintPlan(
      context(),
      { width: 48, height: 48, layers: [LAYER] },
      2,
      palettes,
      new Map(),
    );
    expect(canvases.contextOf(canvas).calls).toEqual([]);
  });

  it("paints a drawn outline in one flat grey", () => {
    paintPlan(
      context(),
      { width: 48, height: 48, layers: [{ ...LAYER, x: 0, flat: "tone" }] },
      1,
      palettes,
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
      palettes,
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
