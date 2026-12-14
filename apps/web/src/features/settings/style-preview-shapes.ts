export interface ShapePoint {
  readonly x: number;
  readonly y: number;
}

const HEXAGON_CORNERS = 6;
const FULL_TURN = 2 * Math.PI;
const POINTING_UP = -Math.PI / 2;
const COORDINATE_DECIMALS = 3;

export const HEXAGON_BOX = 20;
export const HEXAGON_RADIUS = 9;

export const MAP_BOX = { width: 28, height: 20 } as const;
export const ROUTE_START: ShapePoint = { x: 3, y: 17 };
export const ROUTE_END: ShapePoint = { x: 24, y: 4 };

function rounded(value: number): number {
  return Number(value.toFixed(COORDINATE_DECIMALS));
}

export function pointyTopHexagon(
  center: ShapePoint,
  radius: number,
): ShapePoint[] {
  return Array.from({ length: HEXAGON_CORNERS }, (_, corner) => {
    const angle = POINTING_UP + (corner * FULL_TURN) / HEXAGON_CORNERS;
    return {
      x: rounded(center.x + radius * Math.cos(angle)),
      y: rounded(center.y + radius * Math.sin(angle)),
    };
  });
}

function command(letter: string, ...values: number[]): string {
  return letter + values.map(String).join(" ");
}

export function svgBox(width: number, height: number): string {
  return [0, 0, width, height].map(String).join(" ");
}

export function polygonPoints(points: readonly ShapePoint[]): string {
  return points
    .map((point) => [point.x, point.y].map(String).join(","))
    .join(" ");
}

const ROUTE_BEND = { across: 0.45, up: 0.55 } as const;
const ROUTE_DEPARTURE_SHARE = 0.25;
const ROUTE_BEND_EASE_SHARE = 0.1;
const ROUTE_ARRIVAL_SHARE = 0.35;

export function routePath(start: ShapePoint, end: ShapePoint): string {
  const width = end.x - start.x;
  const height = end.y - start.y;
  const bend = {
    x: rounded(start.x + width * ROUTE_BEND.across),
    y: rounded(start.y + height * ROUTE_BEND.up),
  };
  const departure = rounded(start.x + width * ROUTE_DEPARTURE_SHARE);
  const easeIn = rounded(bend.x - width * ROUTE_BEND_EASE_SHARE);
  const arrival = rounded(end.y - height * ROUTE_ARRIVAL_SHARE);
  return [
    command("M", start.x, start.y),
    command("C", departure, start.y, easeIn, bend.y, bend.x, bend.y),
    command("S", end.x, arrival, end.x, end.y),
  ].join(" ");
}

export function dotPath(at: ShapePoint): string {
  return command("M", at.x, at.y) + command("h", 0);
}
