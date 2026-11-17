export const PIXEL_COLORS = [
  "paper",
  "ink",
  "dark",
  "shade",
  "tone",
  "mist",
  "ground",
  "body",
  "sleep",
  "activity",
  "social",
  "learning",
  "gym",
  "drinks",
] as const;

export type PixelColor = (typeof PIXEL_COLORS)[number];

export type PixelLayer =
  | "scene"
  | "prop"
  | "body"
  | "silhouette"
  | "arms"
  | "eyes"
  | "posture"
  | "waistBand"
  | "ankleBand"
  | "wristBand"
  | "neckBand"
  | "glasses"
  | "puff"
  | "frame"
  | "pictogram";

export type PixelPoint = readonly [number, number];

const FOUR_NEIGHBORS: readonly PixelPoint[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const DISK_TOLERANCE = 1e-6;

export function linePoints(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): readonly PixelPoint[] {
  let x = Math.round(fromX);
  let y = Math.round(fromY);
  const endX = Math.round(toX);
  const endY = Math.round(toY);
  const points: PixelPoint[] = [];
  const dx = Math.abs(endX - x);
  const dy = -Math.abs(endY - y);
  const stepX = x < endX ? 1 : -1;
  const stepY = y < endY ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    points.push([x, y]);
    if (x === endX && y === endY) {
      break;
    }
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      x += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      y += stepY;
    }
  }
  return points;
}

export class PixelMask {
  readonly width: number;
  readonly height: number;
  private readonly bits: Uint8Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.bits = new Uint8Array(width * height);
  }

  private inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  has(x: number, y: number): boolean {
    return this.inside(x, y) && this.bits[y * this.width + x] === 1;
  }

  add(x: number, y: number): this {
    if (this.inside(x, y)) {
      this.bits[y * this.width + x] = 1;
    }
    return this;
  }

  remove(x: number, y: number): this {
    if (this.inside(x, y)) {
      this.bits[y * this.width + x] = 0;
    }
    return this;
  }

  rect(x: number, y: number, width: number, height: number): this {
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        this.add(x + column, y + row);
      }
    }
    return this;
  }

  disk(centerX: number, centerY: number, radius: number): this {
    const reach = radius * radius + DISK_TOLERANCE;
    for (
      let y = Math.floor(centerY - radius);
      y <= Math.ceil(centerY + radius);
      y++
    ) {
      for (
        let x = Math.floor(centerX - radius);
        x <= Math.ceil(centerX + radius);
        x++
      ) {
        if ((x - centerX) ** 2 + (y - centerY) ** 2 <= reach) {
          this.add(x, y);
        }
      }
    }
    return this;
  }

  brush(x: number, y: number, width: number): this {
    if (width <= 1) {
      return this.add(x, y);
    }
    if (width === 2) {
      return this.rect(x, y, 2, 2);
    }
    if (width === 3) {
      return this.rect(x - 1, y, 3, 1).rect(x, y - 1, 1, 3);
    }
    if (width === 4) {
      return this.rect(x - 1, y, 4, 2).rect(x, y - 1, 2, 4);
    }
    return this.disk(x, y, width / 2 - 0.3);
  }

  limb(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    width: number,
  ): this {
    for (const [x, y] of linePoints(fromX, fromY, toX, toY)) {
      this.brush(x, y, width);
    }
    return this;
  }

  union(other: PixelMask): this {
    other.each((x, y) => {
      this.add(x, y);
    });
    return this;
  }

  each(visit: (x: number, y: number) => void): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.bits[y * this.width + x] === 1) {
          visit(x, y);
        }
      }
    }
  }
}

export type PixelLegend = Readonly<Record<string, PixelColor>>;

export class PixelGrid {
  readonly width: number;
  readonly height: number;
  layer: PixelLayer | null = null;
  private readonly colors: (PixelColor | null)[];
  private readonly owners: (PixelLayer | null)[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.colors = new Array<PixelColor | null>(width * height).fill(null);
    this.owners = new Array<PixelLayer | null>(width * height).fill(null);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x: number, y: number): PixelColor | null {
    return this.inside(x, y) ? (this.colors[y * this.width + x] ?? null) : null;
  }

  ownerAt(x: number, y: number): PixelLayer | null {
    return this.inside(x, y) ? (this.owners[y * this.width + x] ?? null) : null;
  }

  set(x: number, y: number, color: PixelColor | undefined): this {
    if (!this.inside(x, y) || color === undefined) {
      return this;
    }
    this.colors[y * this.width + x] = color;
    this.owners[y * this.width + x] = this.layer;
    return this;
  }

  rect(
    x: number,
    y: number,
    width: number,
    height: number,
    color: PixelColor,
  ): this {
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        this.set(x + column, y + row, color);
      }
    }
    return this;
  }

  line(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    color: PixelColor,
  ): this {
    for (const [x, y] of linePoints(fromX, fromY, toX, toY)) {
      this.set(x, y, color);
    }
    return this;
  }

  art(
    rows: readonly string[],
    legend: PixelLegend,
    offsetX = 0,
    offsetY = 0,
  ): this {
    rows.forEach((row, rowIndex) => {
      for (let columnIndex = 0; columnIndex < row.length; columnIndex++) {
        const character = row.charAt(columnIndex);
        if (character !== "." && character !== " ") {
          this.set(
            offsetX + columnIndex,
            offsetY + rowIndex,
            legend[character],
          );
        }
      }
    });
    return this;
  }

  stamp(
    mask: PixelMask,
    fill: PixelColor,
    outline: PixelColor | null = "ink",
  ): this {
    if (outline !== null) {
      mask.each((x, y) => {
        for (const [stepX, stepY] of FOUR_NEIGHBORS) {
          if (!mask.has(x + stepX, y + stepY)) {
            this.set(x + stepX, y + stepY, outline);
          }
        }
      });
    }
    mask.each((x, y) => {
      this.set(x, y, fill);
    });
    return this;
  }

  blit(source: PixelGrid, offsetX = 0, offsetY = 0): this {
    source.each((x, y, color, owner) => {
      if (this.inside(offsetX + x, offsetY + y)) {
        const index = (offsetY + y) * this.width + offsetX + x;
        this.colors[index] = color;
        this.owners[index] = owner;
      }
    });
    return this;
  }

  each(
    visit: (
      x: number,
      y: number,
      color: PixelColor,
      owner: PixelLayer | null,
    ) => void,
  ): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const index = y * this.width + x;
        const color = this.colors[index] ?? null;
        if (color !== null) {
          visit(x, y, color, this.owners[index] ?? null);
        }
      }
    }
  }

  only(layers: readonly PixelLayer[]): PixelGrid {
    const kept = new PixelGrid(this.width, this.height);
    this.each((x, y, color, owner) => {
      if (owner !== null && layers.includes(owner)) {
        kept.layer = owner;
        kept.set(x, y, color);
      }
    });
    return kept;
  }

  flat(color: PixelColor): PixelGrid {
    const flattened = new PixelGrid(this.width, this.height);
    this.each((x, y) => {
      flattened.set(x, y, color);
    });
    return flattened;
  }

  recolored(convert: (color: PixelColor) => PixelColor): PixelGrid {
    const converted = new PixelGrid(this.width, this.height);
    this.each((x, y, color, owner) => {
      converted.layer = owner;
      converted.set(x, y, convert(color));
    });
    return converted;
  }

  count(): number {
    let drawn = 0;
    this.each(() => {
      drawn += 1;
    });
    return drawn;
  }

  rows(): readonly (readonly (PixelColor | null)[])[] {
    return Array.from({ length: this.height }, (_, y) =>
      this.colors.slice(y * this.width, (y + 1) * this.width),
    );
  }
}
