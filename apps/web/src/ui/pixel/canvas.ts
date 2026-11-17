import type { PixelColor, PixelGrid } from "./grid";
import type { ImageLayer, PixelPlan } from "./plan";

export type PixelPalette = Readonly<Record<PixelColor, string>>;

export const PALETTE_PROPERTIES: Readonly<Record<PixelColor, `--${string}`>> = {
  paper: "--color-surface-raised",
  ink: "--color-illustration-detail",
  dark: "--color-illustration-dark",
  shade: "--color-illustration-shade",
  tone: "--color-illustration-tone",
  mist: "--color-illustration-mist",
  ground: "--color-illustration-ground",
  body: "--color-area-body-accent",
  sleep: "--color-area-sleep-accent",
  activity: "--color-area-activity-accent",
  social: "--color-area-social-accent",
  learning: "--color-area-learning-accent",
  gym: "--color-area-gym-accent",
  drinks: "--color-area-drinks-accent",
};

export type ArtworkSources = ReadonlyMap<string, HTMLImageElement>;

export type ColorChannels = readonly [number, number, number];

const CHANNELS_PER_PIXEL = 4;
const FULL_CHANNEL = 255;
const RED_LIGHTNESS = 0.299;
const GREEN_LIGHTNESS = 0.587;
const BLUE_LIGHTNESS = 0.114;

export function readPixelPalette(element: Element): PixelPalette {
  const computed = getComputedStyle(element);
  return Object.fromEntries(
    Object.entries(PALETTE_PROPERTIES).map(([color, property]) => [
      color,
      computed.getPropertyValue(property).trim(),
    ]),
  ) as Record<PixelColor, string>;
}

export function paintGrid(
  context: CanvasRenderingContext2D,
  grid: PixelGrid,
  x: number,
  scale: number,
  palette: PixelPalette,
): void {
  let current: PixelColor | null = null;
  grid.each((column, row, color) => {
    if (color !== current) {
      context.fillStyle = palette[color];
      current = color;
    }
    context.fillRect((x + column) * scale, row * scale, scale, scale);
  });
}

export function fadeToGrey(
  pixels: Uint8ClampedArray,
  darkest: ColorChannels,
  lightest: ColorChannels,
): void {
  for (let index = 0; index < pixels.length; index += CHANNELS_PER_PIXEL) {
    if ((pixels[index + 3] ?? 0) === 0) {
      continue;
    }
    const lightness =
      (RED_LIGHTNESS * (pixels[index] ?? 0) +
        GREEN_LIGHTNESS * (pixels[index + 1] ?? 0) +
        BLUE_LIGHTNESS * (pixels[index + 2] ?? 0)) /
      FULL_CHANNEL;
    darkest.forEach((dark, channel) => {
      const light = lightest[channel] ?? FULL_CHANNEL;
      pixels[index + channel] = Math.round(dark + (light - dark) * lightness);
    });
  }
}

function scratchContext(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
): CanvasRenderingContext2D | null {
  const scratch = context.canvas.ownerDocument.createElement("canvas");
  scratch.width = width;
  scratch.height = height;
  return scratch.getContext("2d");
}

function channelsOf(
  context: CanvasRenderingContext2D,
  color: string,
): ColorChannels | null {
  const dot = scratchContext(context, 1, 1);
  if (dot === null) {
    return null;
  }
  dot.fillStyle = color;
  dot.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = dot.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

function drawCell(
  context: CanvasRenderingContext2D,
  layer: ImageLayer,
  image: HTMLImageElement,
  x: number,
  width: number,
  height: number,
): void {
  if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
    context.drawImage(image, x, 0, width, height);
    return;
  }
  const cellWidth = image.naturalWidth / layer.cells;
  context.drawImage(
    image,
    layer.cell * cellWidth,
    0,
    cellWidth,
    image.naturalHeight,
    x,
    0,
    width,
    height,
  );
}

export function paintImage(
  context: CanvasRenderingContext2D,
  layer: ImageLayer,
  image: HTMLImageElement,
  scale: number,
  palette: PixelPalette,
): void {
  const width = layer.width * scale;
  const height = layer.height * scale;
  const x = layer.x * scale;
  const scratch =
    layer.faded || layer.flat !== null
      ? scratchContext(context, width, height)
      : null;
  if (scratch === null) {
    drawCell(context, layer, image, x, width, height);
    return;
  }
  scratch.imageSmoothingEnabled = false;
  drawCell(scratch, layer, image, 0, width, height);
  if (layer.flat !== null) {
    scratch.globalCompositeOperation = "source-in";
    scratch.fillStyle = palette[layer.flat];
    scratch.fillRect(0, 0, width, height);
  }
  if (layer.faded) {
    const darkest = channelsOf(context, palette.shade);
    const lightest = channelsOf(context, palette.paper);
    if (darkest !== null && lightest !== null) {
      const picture = scratch.getImageData(0, 0, width, height);
      fadeToGrey(picture.data, darkest, lightest);
      scratch.putImageData(picture, 0, 0);
    }
  }
  context.drawImage(scratch.canvas, x, 0);
}

export function paintPlan(
  context: CanvasRenderingContext2D,
  plan: PixelPlan | null,
  scale: number,
  palette: PixelPalette,
  sources: ArtworkSources,
): void {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  if (plan === null) {
    return;
  }
  context.imageSmoothingEnabled = false;
  for (const layer of plan.layers) {
    if (layer.kind === "grid") {
      paintGrid(context, layer.grid, layer.x, scale, palette);
      continue;
    }
    const image = sources.get(layer.url);
    if (image !== undefined) {
      paintImage(context, layer, image, scale, palette);
    }
  }
}
