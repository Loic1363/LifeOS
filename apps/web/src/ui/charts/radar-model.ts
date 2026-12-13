export const RADAR_RADIUS = 100;
export const RADAR_RINGS = 4;

const FULL_TURN = 2 * Math.PI;
const QUARTER_TURN = Math.PI / 2;
const PERCENT = 100;
const THIRD = 1 / 3;
const COORDINATE_DECIMALS = 3;

export type RadarVertical = "top" | "middle" | "bottom";
export type RadarHorizontal = "start" | "center" | "end";

export interface RadarPoint {
  readonly x: number;
  readonly y: number;
}

export interface RadarAxisModel {
  readonly end: RadarPoint;
  readonly reading: RadarPoint;
  readonly endPercent: RadarPoint;
  readonly readingPercent: RadarPoint;
  readonly vertical: RadarVertical;
  readonly horizontal: RadarHorizontal;
}

export interface RadarModel {
  readonly width: number;
  readonly height: number;
  readonly center: RadarPoint;
  readonly rings: readonly string[];
  readonly axes: readonly RadarAxisModel[];
  readonly reading: string;
}

function rounded(value: number): number {
  const scale = 10 ** COORDINATE_DECIMALS;
  return Math.round(value * scale) / scale;
}

function share(fraction: number | null): number {
  if (fraction === null || !Number.isFinite(fraction)) {
    return 0;
  }
  return Math.min(1, Math.max(0, fraction));
}

function directionOf(index: number, count: number): RadarPoint {
  const angle = -QUARTER_TURN + (index * FULL_TURN) / count;
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function pointsText(points: readonly RadarPoint[]): string {
  return points
    .map(({ x, y }) => `${String(rounded(x))},${String(rounded(y))}`)
    .join(" ");
}

function verticalOf(share: number): RadarVertical {
  if (share < THIRD) {
    return "top";
  }
  return share > 1 - THIRD ? "bottom" : "middle";
}

function horizontalOf(share: number): RadarHorizontal {
  if (share < THIRD) {
    return "start";
  }
  return share > 1 - THIRD ? "end" : "center";
}

export function radarModel(fractions: readonly (number | null)[]): RadarModel {
  const count = fractions.length;
  const directions = fractions.map((_, index) => directionOf(index, count));
  const xs = directions.map(({ x }) => x * RADAR_RADIUS);
  const ys = directions.map(({ y }) => y * RADAR_RADIUS);
  const left = count < 2 ? -RADAR_RADIUS : Math.min(...xs);
  const right = count < 2 ? RADAR_RADIUS : Math.max(...xs);
  const top = count === 0 ? -RADAR_RADIUS : Math.min(...ys);
  const bottom = count < 2 ? RADAR_RADIUS : Math.max(...ys);
  const width = rounded(right - left);
  const height = rounded(bottom - top);
  const center = { x: -left, y: -top };
  const at = (direction: RadarPoint, length: number): RadarPoint => ({
    x: rounded(center.x + direction.x * length),
    y: rounded(center.y + direction.y * length),
  });
  const percentOf = (point: RadarPoint): RadarPoint => ({
    x: rounded((point.x / width) * PERCENT),
    y: rounded((point.y / height) * PERCENT),
  });
  const axes = directions.map((direction, index) => {
    const end = at(direction, RADAR_RADIUS);
    const reading = at(
      direction,
      share(fractions[index] ?? null) * RADAR_RADIUS,
    );
    return {
      end,
      reading,
      endPercent: percentOf(end),
      readingPercent: percentOf(reading),
      vertical: verticalOf(end.y / height),
      horizontal: horizontalOf(end.x / width),
    };
  });
  const rings = Array.from({ length: RADAR_RINGS }, (_, ring) =>
    pointsText(
      directions.map((direction) =>
        at(direction, ((ring + 1) / RADAR_RINGS) * RADAR_RADIUS),
      ),
    ),
  );
  return {
    width,
    height,
    center: { x: rounded(center.x), y: rounded(center.y) },
    rings,
    axes,
    reading: pointsText(axes.map((axis) => axis.reading)),
  };
}
