import { describe, expect, it } from "vitest";
import { dayInputSchema } from "./day.js";
import {
  ALCOHOLIC_DRINK_TYPES,
  LOG_DAY_START_HOUR,
  NO_DRINK_TIMES,
  drinkTimesSchema,
} from "./drink-times.js";

describe("drinkTimesSchema", () => {
  it("holds one list of instants per alcoholic type", () => {
    expect(Object.keys(drinkTimesSchema.shape)).toEqual([
      ...ALCOHOLIC_DRINK_TYPES,
    ]);
  });

  it("fills in the types that are left out", () => {
    expect(
      drinkTimesSchema.parse({ beer: ["2026-11-13T15:28:07.000Z"] }),
    ).toEqual({
      beer: ["2026-11-13T15:28:07.000Z"],
      wine: [],
      spirits: [],
    });
  });

  it("accepts a response of its own as an input again", () => {
    const parsed = drinkTimesSchema.parse({
      wine: ["2026-11-13T19:00:00.000Z", "2026-11-13T20:15:00.000Z"],
    });

    expect(drinkTimesSchema.parse(parsed)).toEqual(parsed);
  });

  it.each(["16:28", "2026-11-13", "2026-11-13T16:28:00", ""])(
    "refuses %s, which is not an instant",
    (text) => {
      expect(drinkTimesSchema.safeParse({ beer: [text] }).success).toBe(false);
    },
  );

  it("refuses a time for a drink without alcohol", () => {
    expect(
      drinkTimesSchema.safeParse({ water: ["2026-11-13T15:28:07.000Z"] })
        .success,
    ).toBe(false);
  });

  it("starts the log day at five", () => {
    expect(LOG_DAY_START_HOUR).toBe(5);
  });
});

describe("the drink times of a day input", () => {
  it("are empty when the body does not mention them", () => {
    expect(dayInputSchema.parse({}).drinkTimes).toEqual(NO_DRINK_TIMES);
  });

  it("point at the instant that is wrong by its type and position", () => {
    const result = dayInputSchema.safeParse({
      drinks: [{ type: "beer", quantity: 2 }],
      drinkTimes: { beer: ["2026-11-13T15:28:07.000Z", "soon"] },
    });

    expect(
      result.success ? [] : result.error.issues.map((issue) => issue.path),
    ).toEqual([["drinkTimes", "beer", 1]]);
  });
});
