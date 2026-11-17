import { describe, expect, it } from "vitest";
import { PixelGrid, PixelMask, linePoints } from "./grid";

describe("linePoints", () => {
  it("walks whole pixels from one end to the other", () => {
    expect(linePoints(0, 0, 3, 1)).toEqual([
      [0, 0],
      [1, 0],
      [2, 1],
      [3, 1],
    ]);
    expect(linePoints(2.4, 1.6, 2, 2)).toEqual([[2, 2]]);
  });
});

describe("PixelMask", () => {
  it("ignores points outside its cell", () => {
    const mask = new PixelMask(4, 4).add(-1, 0).add(4, 4).add(1, 1);
    const points: string[] = [];
    mask.each((x, y) => points.push(`${String(x)},${String(y)}`));
    expect(points).toEqual(["1,1"]);
    expect(mask.has(9, 9)).toBe(false);
  });

  it("draws a brush of one, four, five and twelve pixels by width", () => {
    const sizes = [1, 2, 3, 4].map((width) => {
      let pixels = 0;
      new PixelMask(9, 9).brush(4, 4, width).each(() => {
        pixels += 1;
      });
      return pixels;
    });
    expect(sizes).toEqual([1, 4, 5, 12]);
  });

  it("joins masks and removes single pixels", () => {
    const mask = new PixelMask(4, 1)
      .rect(0, 0, 2, 1)
      .union(new PixelMask(4, 1).add(3, 0))
      .remove(0, 0);
    expect([0, 1, 2, 3].map((x) => mask.has(x, 0))).toEqual([
      false,
      true,
      false,
      true,
    ]);
  });
});

describe("PixelGrid", () => {
  it("stamps a filled shape with a one-pixel outline", () => {
    const grid = new PixelGrid(5, 5).stamp(
      new PixelMask(5, 5).rect(2, 2, 1, 1),
      "tone",
    );
    expect(grid.rows()).toEqual([
      [null, null, null, null, null],
      [null, null, "ink", null, null],
      [null, "ink", "tone", "ink", null],
      [null, null, "ink", null, null],
      [null, null, null, null, null],
    ]);
  });

  it("draws rows of characters through a legend and skips dots", () => {
    const grid = new PixelGrid(3, 2).art(["X.o", ".?X"], {
      X: "sleep",
      o: "ink",
    });
    expect(grid.rows()).toEqual([
      ["sleep", null, "ink"],
      [null, null, "sleep"],
    ]);
  });

  it("remembers which layer drew each pixel and keeps only chosen layers", () => {
    const grid = new PixelGrid(3, 1);
    grid.layer = "body";
    grid.set(0, 0, "ink").set(1, 0, "ink");
    grid.layer = "glasses";
    grid.set(1, 0, "learning").set(2, 0, "learning");
    expect(grid.ownerAt(0, 0)).toBe("body");
    expect(grid.only(["glasses"]).rows()).toEqual([
      [null, "learning", "learning"],
    ]);
    expect(grid.only(["body"]).count()).toBe(1);
  });

  it("copies another grid at an offset, cut at its edges", () => {
    const source = new PixelGrid(2, 1).set(0, 0, "ink").set(1, 0, "tone");
    expect(new PixelGrid(2, 1).blit(source, 1, 0).rows()).toEqual([
      [null, "ink"],
    ]);
  });

  it("flattens and recolors every drawn pixel", () => {
    const grid = new PixelGrid(2, 1).set(0, 0, "ink");
    expect(grid.flat("tone").rows()).toEqual([["tone", null]]);
    expect(grid.recolored(() => "shade").rows()).toEqual([["shade", null]]);
  });
});
