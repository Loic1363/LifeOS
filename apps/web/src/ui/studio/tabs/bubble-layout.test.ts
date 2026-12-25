import { describe, expect, it } from "vitest";
import { bubbleLayout, type BubbleValue } from "./bubble-layout";

const BOX = { width: 700, height: 280, gap: 6, largestShare: 0.8 };

const TEN: readonly BubbleValue[] = [9, 7, 5, 5, 4, 3, 2, 2, 1, 1].map(
  (value, index) => ({ key: `person-${String(index)}`, value }),
);

function separated(
  bubbles: ReturnType<typeof bubbleLayout>,
): readonly string[] {
  const touching: string[] = [];
  bubbles.forEach((one, index) => {
    for (const other of bubbles.slice(index + 1)) {
      if (
        Math.hypot(one.x - other.x, one.y - other.y) <
        one.radius + other.radius
      ) {
        touching.push(`${one.key} and ${other.key}`);
      }
    }
  });
  return touching;
}

describe("bubbleLayout", () => {
  it("places nothing without a value or without room", () => {
    expect(bubbleLayout([], BOX)).toEqual([]);
    expect(bubbleLayout([{ key: "a", value: 0 }], BOX)).toEqual([]);
    expect(bubbleLayout(TEN, { ...BOX, width: 0 })).toEqual([]);
  });

  it("gives the same picture for the same data", () => {
    expect(bubbleLayout(TEN, BOX)).toEqual(bubbleLayout(TEN, BOX));
    expect(bubbleLayout([...TEN], { ...BOX })).toEqual(bubbleLayout(TEN, BOX));
  });

  it("never lets two bubbles overlap, whatever the counts and the box", () => {
    const sets: readonly (readonly number[])[] = [
      [1],
      [1, 1],
      [9, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [30, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [12, 11, 10, 9, 8, 7, 6, 5, 4, 3],
    ];
    const boxes = [
      BOX,
      { ...BOX, width: 340, height: 280 },
      { ...BOX, width: 1200, height: 200 },
      { ...BOX, width: 300, height: 300 },
    ];
    for (const counts of sets) {
      const values = counts.map((value, index) => ({
        key: String(index),
        value,
      }));
      for (const box of boxes) {
        const bubbles = bubbleLayout(values, box);
        expect(bubbles).toHaveLength(values.length);
        expect(separated(bubbles)).toEqual([]);
      }
    }
  });

  it("keeps every bubble inside its box", () => {
    for (const box of [BOX, { ...BOX, width: 340 }]) {
      for (const { x, y, radius } of bubbleLayout(TEN, box)) {
        expect(x - radius).toBeGreaterThanOrEqual(0);
        expect(y - radius).toBeGreaterThanOrEqual(0);
        expect(x + radius).toBeLessThanOrEqual(box.width + 1e-9);
        expect(y + radius).toBeLessThanOrEqual(box.height + 1e-9);
      }
    }
  });

  it("makes the area, not the radius, follow the count", () => {
    const [nine, , , , four] = bubbleLayout(TEN, BOX);
    const area = (radius: number): number => Math.PI * radius * radius;

    expect(area(nine?.radius ?? 0) / area(four?.radius ?? 1)).toBeCloseTo(
      9 / 4,
      6,
    );
  });

  it("keeps a lone bubble from filling the box", () => {
    const [alone] = bubbleLayout([{ key: "a", value: 3 }], BOX);

    expect((alone?.radius ?? 0) * 2).toBeLessThanOrEqual(
      BOX.height * 0.8 + 1e-9,
    );
  });
});
