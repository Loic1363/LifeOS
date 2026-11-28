import { describe, expect, it } from "vitest";
import {
  ALCOHOL_FREE_STRETCH_STATES,
  alcoholFreeStretchResponseSchema,
} from "./alcohol-free-stretch.js";

const COUNTING = {
  state: "counting",
  currentStretchStart: "2026-11-13T15:28:00.000Z",
  countedFrom: "last_drink",
  lastDrinkDay: "2026-11-13",
  longestStretch: {
    start: "2026-10-06T16:00:00.000Z",
    end: "2026-10-24T20:00:00.000Z",
  },
};

describe("alcoholFreeStretchResponseSchema", () => {
  it("accepts the state without any alcoholic drink", () => {
    expect(
      alcoholFreeStretchResponseSchema.parse({ state: "no_data" }),
    ).toEqual({ state: "no_data" });
  });

  it("accepts a stretch with a longest stretch that has ended", () => {
    expect(alcoholFreeStretchResponseSchema.parse(COUNTING)).toEqual(COUNTING);
  });

  it("accepts a longest stretch that is still going", () => {
    const current = {
      ...COUNTING,
      longestStretch: { start: COUNTING.currentStretchStart, end: null },
    };

    expect(alcoholFreeStretchResponseSchema.parse(current)).toEqual(current);
  });

  it("refuses figures on the state without data", () => {
    expect(
      alcoholFreeStretchResponseSchema.safeParse({
        ...COUNTING,
        state: "no_data",
      }).success,
    ).toBe(false);
  });

  it("refuses a start that is not an instant", () => {
    expect(
      alcoholFreeStretchResponseSchema.safeParse({
        ...COUNTING,
        currentStretchStart: "2026-11-13 16:28",
      }).success,
    ).toBe(false);
  });

  it("refuses a counting stretch without the log day of its last drink", () => {
    const withoutDay = {
      state: COUNTING.state,
      currentStretchStart: COUNTING.currentStretchStart,
      longestStretch: COUNTING.longestStretch,
    };

    expect(alcoholFreeStretchResponseSchema.safeParse(withoutDay).success).toBe(
      false,
    );
    expect(
      alcoholFreeStretchResponseSchema.safeParse({
        ...COUNTING,
        lastDrinkDay: "13-11-2026",
      }).success,
    ).toBe(false);
  });

  it("names its two states", () => {
    expect(ALCOHOL_FREE_STRETCH_STATES).toEqual(["no_data", "counting"]);
  });
});
