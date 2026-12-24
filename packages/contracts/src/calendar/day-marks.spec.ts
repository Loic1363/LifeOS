import { describe, expect, it } from "vitest";
import {
  PUBLIC_DAY_KEYS,
  dayMarkSchema,
  dayMarksQuerySchema,
  dayMarksResponseSchema,
} from "./day-marks.js";

const CHRISTMAS = {
  date: "2026-12-25",
  publicDays: [{ key: "christmas-day", kind: "holiday" }],
  dayOff: true,
  outings: 1,
  alcoholicDrinks: 3,
};

describe("day marks", () => {
  it("name the ten Belgian holidays and the two eves", () => {
    expect(PUBLIC_DAY_KEYS).toHaveLength(12);
  });

  it("accept a day with every reason", () => {
    expect(dayMarkSchema.parse(CHRISTMAS)).toEqual(CHRISTMAS);
  });

  it("refuse an unknown public day, a negative count and a part of a drink", () => {
    expect(
      dayMarkSchema.safeParse({
        ...CHRISTMAS,
        publicDays: [{ key: "boxing-day", kind: "holiday" }],
      }).success,
    ).toBe(false);
    expect(dayMarkSchema.safeParse({ ...CHRISTMAS, outings: -1 }).success).toBe(
      false,
    );
    expect(
      dayMarkSchema.safeParse({ ...CHRISTMAS, alcoholicDrinks: 1.5 }).success,
    ).toBe(false);
  });

  it("ask for a range of two dates and answer with its country", () => {
    expect(
      dayMarksQuerySchema.safeParse({ from: "2026-12-01", to: "2026-12-31" })
        .success,
    ).toBe(true);
    expect(
      dayMarksResponseSchema.parse({
        country: "BE",
        from: "2026-12-01",
        to: "2026-12-31",
        days: [CHRISTMAS],
      }).country,
    ).toBe("BE");
    expect(
      dayMarksResponseSchema.safeParse({
        country: "FR",
        from: "2026-12-01",
        to: "2026-12-31",
        days: [],
      }).success,
    ).toBe(false);
  });
});
