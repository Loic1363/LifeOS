import { describe, expect, it } from "vitest";
import { dotLayoutOf } from "../dot-stacks";
import { matrixLayoutOf } from "../matrix-layout";
import {
  filledSharesOf,
  squarePitchOf,
  squaresFor,
  squareStepOf,
} from "./square-stacks";

describe("the squares of an amount", () => {
  it("are as many as the amount needs, the last one filled in part", () => {
    expect(squaresFor(8.8, 1)).toBe(9);
    expect(squaresFor(0.3, 0.1)).toBe(3);
    expect(squaresFor(0, 1)).toBe(0);
    expect(filledSharesOf(2.5, 1, 4)).toEqual([1, 1, 0.5, 0]);
    expect(filledSharesOf(0.3, 0.1, 3)).toEqual([1, 1, 1]);
  });

  it("stand for the smallest step that keeps their number low", () => {
    const steps = [100, 250, 500, 1000];

    expect(squareStepOf(0, steps, 8)).toBe(100);
    expect(squareStepOf(800, steps, 8)).toBe(100);
    expect(squareStepOf(801, steps, 8)).toBe(250);
    expect(squareStepOf(90_000, steps, 8)).toBe(1000);
  });

  it("fit the height and the slot of their column", () => {
    expect(squarePitchOf(7, 40)).toBe(25);
    expect(squarePitchOf(10, 40)).toBe(17);
    expect(squarePitchOf(7, 11)).toBe(11);
    expect(squarePitchOf(500, 40)).toBe(2);
  });
});

describe("the day matrix of a page with tabs", () => {
  const numbered = { firstRow: 0, inTabs: true, numbered: true } as const;

  it("shows 34 weeks at most when it holds numbers, the latest ones", () => {
    const layout = matrixLayoutOf({
      ...numbered,
      days: 365,
      width: 780,
      onPhone: false,
    });

    expect(layout).toMatchObject({ weeks: 34, hiddenDays: 133, firstRow: 0 });
    expect(layout.cell).toBeGreaterThanOrEqual(18);
    expect(
      matrixLayoutOf({ ...numbered, days: 365, width: 5000, onPhone: false })
        .weeks,
    ).toBe(34);
  });

  it("shows the whole year without numbers", () => {
    expect(
      matrixLayoutOf({
        days: 365,
        firstRow: 0,
        width: 780,
        onPhone: false,
        inTabs: true,
      }),
    ).toMatchObject({ weeks: 53, hiddenDays: 0 });
  });

  it("leaves the names of the days out on the phone, for squares that hold a number", () => {
    const layout = matrixLayoutOf({
      ...numbered,
      days: 365,
      width: 334,
      onPhone: true,
    });

    expect(layout).toMatchObject({ names: 0, weeks: 16 });
    expect(layout.cell).toBeGreaterThanOrEqual(17);
    expect(layout.weeks * layout.pitch - layout.gap).toBeLessThanOrEqual(334);
  });
});

describe("the dots of a page with tabs", () => {
  it("keep their size with two weeks of 34 drinks beside ten light ones", () => {
    const weeks = [4, 1, 5, 7, 6, 2, 5, 7, 3, 34, 34, 2];
    const layout = dotLayoutOf(weeks, 7, {
      width: 696,
      gap: 10,
      leastSlot: 30,
      largestPitch: 25,
      height: 175,
    });

    expect(layout.pitch).toBe(25);
    expect(
      layout.slots.reduce((sum, slot) => sum + slot, 11 * 10),
    ).toBeLessThanOrEqual(696.01);
  });
});
