import { describe, expect, it } from "vitest";
import { easings } from "../tokens/scale";
import { cubicBezierCss, easingOf } from "./cubic-bezier";

describe("cubicBezierCss", () => {
  it("writes the points of an easing token as a CSS timing function", () => {
    expect(cubicBezierCss(easings.decelerate)).toBe(
      "cubic-bezier(0.16, 1, 0.3, 1)",
    );
    expect(cubicBezierCss(easings.standard)).toBe(
      "cubic-bezier(0.4, 0, 0.2, 1)",
    );
  });
});

describe("easingOf", () => {
  it("starts at 0, ends at 1 and stays there outside the range", () => {
    const ease = easingOf(easings.decelerate);

    expect(ease(-1)).toBe(0);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(2)).toBe(1);
  });

  it("follows a straight line for linear points", () => {
    const linear = easingOf([0, 0, 1, 1]);

    for (const progress of [0.1, 0.25, 0.5, 0.9]) {
      expect(linear(progress)).toBeCloseTo(progress, 4);
    }
  });

  it("decelerates: most of the way is covered early and it never goes back", () => {
    const ease = easingOf(easings.decelerate);
    const samples = Array.from({ length: 21 }, (_, index) => ease(index / 20));

    expect(ease(0.5)).toBeGreaterThan(0.85);
    for (let index = 1; index < samples.length; index += 1) {
      expect(samples[index]).toBeGreaterThanOrEqual(samples[index - 1] ?? 0);
    }
  });
});
