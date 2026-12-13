import { describe, expect, it } from "vitest";
import { RADAR_RADIUS, RADAR_RINGS, radarModel } from "./radar-model";

const HALF_SQUARE_ROOT_OF_THREE = Math.sqrt(3) / 2;

describe("the radar model", () => {
  it("puts the first axis at the top and the others clockwise", () => {
    const model = radarModel([1, 1, 1]);
    const [health, social, learning] = model.axes;

    expect(health?.end.y).toBe(0);
    expect(health?.end.x).toBeCloseTo(model.width / 2, 2);
    expect(social?.end.x).toBeCloseTo(model.width, 2);
    expect(learning?.end.x).toBeCloseTo(0, 2);
    expect(social?.end.y).toBeCloseTo(model.height, 2);
    expect(learning?.end.y).toBeCloseTo(model.height, 2);
  });

  it("fits the box to the outer polygon: a triangle is wider than tall", () => {
    const model = radarModel([0.5, 0.5, 0.5]);

    expect(model.width).toBeCloseTo(
      2 * RADAR_RADIUS * HALF_SQUARE_ROOT_OF_THREE,
      2,
    );
    expect(model.height).toBeCloseTo(1.5 * RADAR_RADIUS, 2);
    expect(model.center.x).toBeCloseTo(model.width / 2, 2);
    expect(model.center.y).toBe(RADAR_RADIUS);
  });

  it("places each reading at its share of the axis, clamped between 0 and 1", () => {
    const model = radarModel([0.59, 1.4, -0.2]);
    const [health, social, learning] = model.axes;

    expect(health?.reading).toEqual({
      x: model.center.x,
      y: Math.round((model.center.y - 0.59 * RADAR_RADIUS) * 1000) / 1000,
    });
    expect(social?.reading).toEqual(social?.end);
    expect(learning?.reading).toEqual(model.center);
  });

  it("draws a missing share at the centre", () => {
    const model = radarModel([null, 0.5, 0.5]);

    expect(model.axes[0]?.reading).toEqual(model.center);
  });

  it("draws four rings, the last one on the axis ends", () => {
    const model = radarModel([0.3, 0.6, 0.9]);
    const ends = model.axes
      .map(({ end }) => `${String(end.x)},${String(end.y)}`)
      .join(" ");

    expect(model.rings).toHaveLength(RADAR_RINGS);
    expect(model.rings.at(-1)).toBe(ends);
  });

  it("gives the points in percent of the box, and where each label goes", () => {
    const model = radarModel([1, 0.5, 0.25]);

    expect(
      model.axes.map(({ endPercent, vertical, horizontal }) => [
        Math.round(endPercent.x),
        Math.round(endPercent.y),
        vertical,
        horizontal,
      ]),
    ).toEqual([
      [50, 0, "top", "center"],
      [100, 100, "bottom", "end"],
      [0, 100, "bottom", "start"],
    ]);
    expect(model.axes[0]?.readingPercent).toEqual({ x: 50, y: 0 });
  });

  it("places the labels of four axes on the four sides", () => {
    const model = radarModel([1, 1, 1, 1]);

    expect(
      model.axes.map(({ vertical, horizontal }) => `${vertical} ${horizontal}`),
    ).toEqual(["top center", "middle end", "bottom center", "middle start"]);
  });
});
