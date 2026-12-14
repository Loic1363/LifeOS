import { describe, expect, it } from "vitest";
import {
  dotPath,
  HEXAGON_BOX,
  HEXAGON_RADIUS,
  MAP_BOX,
  pointyTopHexagon,
  polygonPoints,
  ROUTE_END,
  ROUTE_START,
  routePath,
  svgBox,
  type ShapePoint,
} from "./style-preview-shapes";

const CENTER: ShapePoint = { x: 10, y: 10 };
const PRECISION = 2;

function distance(first: ShapePoint, second: ShapePoint): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

describe("the pointy-top hexagon", () => {
  const corners = pointyTopHexagon(CENTER, HEXAGON_RADIUS);

  it("has six corners, all at the radius from the centre", () => {
    expect(corners).toHaveLength(6);
    for (const corner of corners) {
      expect(distance(corner, CENTER)).toBeCloseTo(HEXAGON_RADIUS, PRECISION);
    }
  });

  it("has six sides of the same length, so it is regular", () => {
    const sides = corners.map((corner, index) =>
      distance(corner, corners[(index + 1) % corners.length] ?? corner),
    );
    for (const side of sides) {
      expect(side).toBeCloseTo(HEXAGON_RADIUS, PRECISION);
    }
  });

  it("points up: its first corner is straight above the centre and its lowest straight below", () => {
    expect(corners[0]).toEqual({ x: CENTER.x, y: CENTER.y - HEXAGON_RADIUS });
    expect(corners[3]).toEqual({ x: CENTER.x, y: CENTER.y + HEXAGON_RADIUS });
  });

  it("fits inside its drawing box", () => {
    for (const corner of pointyTopHexagon(
      { x: HEXAGON_BOX / 2, y: HEXAGON_BOX / 2 },
      HEXAGON_RADIUS,
    )) {
      expect(corner.x).toBeGreaterThanOrEqual(0);
      expect(corner.x).toBeLessThanOrEqual(HEXAGON_BOX);
      expect(corner.y).toBeGreaterThanOrEqual(0);
      expect(corner.y).toBeLessThanOrEqual(HEXAGON_BOX);
    }
  });

  it("writes its corners as SVG polygon points", () => {
    expect(
      polygonPoints([
        { x: 1, y: 2 },
        { x: 3.5, y: 4 },
      ]),
    ).toBe("1,2 3.5,4");
  });

  it("writes a drawing box from the origin as an SVG view box", () => {
    expect(svgBox(HEXAGON_BOX, HEXAGON_BOX)).toBe("0 0 20 20");
    expect(svgBox(MAP_BOX.width, MAP_BOX.height)).toBe("0 0 28 20");
  });
});

describe("the route of the map tile", () => {
  it("is one curve from its start to its end", () => {
    const path = routePath(ROUTE_START, ROUTE_END);
    const numbers = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

    expect(path.match(/[A-Za-z]/g)).toEqual(["M", "C", "S"]);
    expect(numbers.slice(0, 2)).toEqual([ROUTE_START.x, ROUTE_START.y]);
    expect(numbers.slice(-2)).toEqual([ROUTE_END.x, ROUTE_END.y]);
  });

  it("climbs from the lower left to the upper right of the tile", () => {
    for (const point of [ROUTE_START, ROUTE_END]) {
      expect(point.x).toBeGreaterThan(0);
      expect(point.x).toBeLessThan(MAP_BOX.width);
      expect(point.y).toBeGreaterThan(0);
      expect(point.y).toBeLessThan(MAP_BOX.height);
    }
    expect(ROUTE_END.x).toBeGreaterThan(ROUTE_START.x);
    expect(ROUTE_END.y).toBeLessThan(ROUTE_START.y);
  });

  it("marks a point with a dot drawn as a path of no length", () => {
    expect(dotPath({ x: 24, y: 4 })).toBe("M24 4h0");
  });
});
