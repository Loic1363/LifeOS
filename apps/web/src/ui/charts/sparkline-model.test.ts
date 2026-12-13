import { describe, expect, it } from "vitest";
import { sparklineModel } from "./sparkline-model";

describe("the sparkline model", () => {
  it("draws nothing with fewer than two values", () => {
    expect(sparklineModel([])).toEqual({ drawn: false });
    expect(sparklineModel([640])).toEqual({ drawn: false });
  });

  it("spreads the values across the width, the lowest at the bottom and the highest at the top", () => {
    expect(sparklineModel([600, 700, 650])).toEqual({
      drawn: true,
      line: "M0 100 L50 0 L100 50",
      area: "M0 100 L50 0 L100 50 L100 100 L0 100 Z",
      end: { xPercent: 100, yPercent: 50 },
    });
  });

  it("draws a flat history through the middle", () => {
    const model = sparklineModel([500, 500, 500]);

    expect(model.drawn && model.line).toBe("M0 50 L50 50 L100 50");
  });

  it("leaves out a value that is not a number", () => {
    const model = sparklineModel([100, Number.NaN, 300]);

    expect(model.drawn && model.line).toBe("M0 100 L100 0");
  });
});
