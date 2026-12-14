import { describe, expect, it } from "vitest";
import type { Coordinates } from "./coordinates.js";
import type { TrackLine } from "./track-lines.js";
import {
  TRACK_POINTS_MAX,
  pointCount,
  pointImportances,
  simplifiedLines,
} from "./track-simplification.js";

function wavyLine(points: number, startLongitude = 172.5): TrackLine {
  return Array.from({ length: points }, (_, index) => ({
    latitude: -43.55 + Math.sin(index / 7) * 0.01,
    longitude: startLongitude + index * 0.0005,
  }));
}

describe("the importance of each point", () => {
  it("is zero along a straight line and infinite at both ends", () => {
    const straight = [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }));

    expect(pointImportances(straight)).toEqual([
      Number.POSITIVE_INFINITY,
      0,
      0,
      0,
      Number.POSITIVE_INFINITY,
    ]);
  });

  it("is highest at a corner", () => {
    const corner = [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 50 },
      { x: 100, y: 100 },
    ];
    const importances = pointImportances(corner);

    expect(importances.indexOf(Math.max(...importances.slice(1, -1)))).toBe(2);
  });
});

describe("the simplified track", () => {
  it("is the track itself when it holds few enough points", () => {
    const lines = [wavyLine(40), wavyLine(30, 172.7)];

    expect(simplifiedLines(lines)).toEqual(lines);
  });

  it("holds at most 600 points and keeps both ends of every line", () => {
    const lines = [wavyLine(2_000), wavyLine(900, 172.7), wavyLine(3, 172.9)];
    const simplified = simplifiedLines(lines);

    expect(pointCount(simplified)).toBeLessThanOrEqual(TRACK_POINTS_MAX);
    expect(pointCount(simplified)).toBeGreaterThan(TRACK_POINTS_MAX - 3);
    simplified.forEach((line, index) => {
      const original = lines[index] ?? [];
      expect(line[0]).toEqual(original[0]);
      expect(line.at(-1)).toEqual(original.at(-1));
    });
  });

  it("keeps the corner of a line before its straight stretches", () => {
    const corner: Coordinates[] = [
      ...Array.from({ length: 50 }, (_, index) => ({
        latitude: -43.6,
        longitude: 172.5 + index * 0.001,
      })),
      ...Array.from({ length: 50 }, (_, index) => ({
        latitude: -43.6 + (index + 1) * 0.001,
        longitude: 172.549,
      })),
    ];

    expect(simplifiedLines([corner], 3)).toEqual([
      [corner[0], corner[49], corner[99]],
    ]);
  });

  it("is the same for the same track", () => {
    const lines = [wavyLine(1_500)];

    expect(simplifiedLines(lines, 100)).toEqual(simplifiedLines(lines, 100));
  });

  it("keeps the longest lines when there are more lines than the bound allows", () => {
    const short = wavyLine(2);
    const long = wavyLine(10, 172.8);
    const simplified = simplifiedLines([short, short, long, short], 4);

    expect(simplified).toHaveLength(2);
    expect(simplified[1]?.[0]).toEqual(long[0]);
    expect(pointCount(simplified)).toBe(4);
  });
});
