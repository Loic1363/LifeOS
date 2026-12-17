import { describe, expect, it } from "vitest";
import { EMPTY_GOALS } from "../goals/goals.js";
import { betterSide } from "./better-direction.js";
import { STATISTIC_SERIES_KEYS } from "./statistic-series.js";

describe("betterSide", () => {
  const sidesOf = (side: "high" | "low" | null) =>
    STATISTIC_SERIES_KEYS.filter(
      (key) => betterSide(key, EMPTY_GOALS, 100) === side,
    );

  it("says which way counts as better for each series without any goal", () => {
    expect(sidesOf("low")).toEqual([
      "weight",
      "awakeTime",
      "restingHeartRate",
      "stress",
      "alcoholicDrinks",
    ]);
    expect(sidesOf(null)).toEqual(["coffee", "water", "outings"]);
    expect(sidesOf("high")).toHaveLength(14);
  });

  it("turns the weight toward the target", () => {
    const toward = (targetWeightKg: number) =>
      betterSide("weight", { ...EMPTY_GOALS, targetWeightKg }, 80);

    expect(toward(75)).toBe("low");
    expect(toward(85)).toBe("high");
    expect(toward(80)).toBeNull();
  });

  it("follows the planned weekly change without a target weight", () => {
    expect(
      betterSide("weight", { ...EMPTY_GOALS, weeklyWeightChangeKg: 0.2 }, 80),
    ).toBe("high");
  });

  it("counts more outings as better once a weekly target is set", () => {
    expect(
      betterSide("outings", { ...EMPTY_GOALS, weeklyOutings: 2 }, null),
    ).toBe("high");
  });
});
