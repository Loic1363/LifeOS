import { describe, expect, it } from "vitest";
import {
  DEFAULT_ABV_PERCENT,
  DEFAULT_SIZE_ML,
  SERVINGS_PER_DAY_MAX,
  drinkServingSchema,
  drinkServingsSchema,
} from "./drinks.js";

function issuePaths(value: unknown): readonly string[] {
  const result = drinkServingSchema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

describe("drinkServingSchema", () => {
  it("fills in the default size and the default ABV of each type", () => {
    expect(drinkServingSchema.parse({ type: "beer", quantity: 2 })).toEqual({
      type: "beer",
      sizeMl: DEFAULT_SIZE_ML.beer,
      quantity: 2,
      abvPercent: DEFAULT_ABV_PERCENT.beer,
    });
    expect(drinkServingSchema.parse({ type: "wine", quantity: 1 })).toEqual({
      type: "wine",
      sizeMl: 125,
      quantity: 1,
      abvPercent: 12,
    });
    expect(drinkServingSchema.parse({ type: "spirits", quantity: 1 })).toEqual({
      type: "spirits",
      sizeMl: 40,
      quantity: 1,
      abvPercent: 40,
    });
  });

  it("gives water and soda a size and no ABV", () => {
    expect(drinkServingSchema.parse({ type: "water", quantity: 6 })).toEqual({
      type: "water",
      sizeMl: 250,
      quantity: 6,
      abvPercent: null,
    });
    expect(drinkServingSchema.parse({ type: "soda", quantity: 1 })).toEqual({
      type: "soda",
      sizeMl: 330,
      quantity: 1,
      abvPercent: null,
    });
  });

  it("gives coffee neither a size nor an ABV", () => {
    expect(drinkServingSchema.parse({ type: "coffee", quantity: 3 })).toEqual({
      type: "coffee",
      sizeMl: null,
      quantity: 3,
      abvPercent: null,
    });
  });

  it("accepts a response of its own as an input again", () => {
    const parsed = drinkServingSchema.parse({ type: "beer", quantity: 2 });

    expect(drinkServingSchema.parse(parsed)).toEqual(parsed);
  });

  it("accepts every allowed size", () => {
    for (const sizeMl of [500, 330, 250]) {
      expect(
        drinkServingSchema.parse({ type: "beer", sizeMl, quantity: 1 }).sizeMl,
      ).toBe(sizeMl);
    }
  });

  it("refuses a size that the type does not allow", () => {
    expect(issuePaths({ type: "beer", sizeMl: 400, quantity: 1 })).toEqual([
      "sizeMl",
    ]);
    expect(issuePaths({ type: "water", sizeMl: 330, quantity: 1 })).toEqual([
      "sizeMl",
    ]);
  });

  it("refuses a size on coffee and an ABV on water", () => {
    expect(issuePaths({ type: "coffee", sizeMl: 250, quantity: 1 })).toEqual([
      "sizeMl",
    ]);
    expect(issuePaths({ type: "water", quantity: 1, abvPercent: 5 })).toEqual([
      "abvPercent",
    ]);
  });

  it("refuses an unknown type", () => {
    expect(issuePaths({ type: "tea", quantity: 1 }).length).toBeGreaterThan(0);
  });

  it("refuses a field it does not know, naming it in the message", () => {
    const result = drinkServingSchema.safeParse({
      type: "beer",
      quantity: 1,
      strength: 5,
    });

    expect(result.success).toBe(false);
    expect(
      result.success ? [] : result.error.issues.map((issue) => issue.message),
    ).toEqual(['Unrecognized key: "strength"']);
  });

  it("accepts the bounds of the quantity and refuses what lies outside", () => {
    expect(
      drinkServingSchema.parse({ type: "coffee", quantity: 1 }).quantity,
    ).toBe(1);
    expect(
      drinkServingSchema.parse({ type: "coffee", quantity: 50 }).quantity,
    ).toBe(50);
    expect(issuePaths({ type: "coffee", quantity: 0 })).toEqual(["quantity"]);
    expect(issuePaths({ type: "coffee", quantity: 51 })).toEqual(["quantity"]);
    expect(issuePaths({ type: "coffee", quantity: 1.5 })).toEqual(["quantity"]);
  });

  it("accepts the bounds of the ABV and refuses what lies outside", () => {
    expect(
      drinkServingSchema.parse({ type: "beer", quantity: 1, abvPercent: 0.5 })
        .abvPercent,
    ).toBe(0.5);
    expect(
      drinkServingSchema.parse({ type: "beer", quantity: 1, abvPercent: 70 })
        .abvPercent,
    ).toBe(70);
    expect(issuePaths({ type: "beer", quantity: 1, abvPercent: 0.4 })).toEqual([
      "abvPercent",
    ]);
    expect(issuePaths({ type: "beer", quantity: 1, abvPercent: 70.1 })).toEqual(
      ["abvPercent"],
    );
    expect(issuePaths({ type: "beer", quantity: 1, abvPercent: 5.55 })).toEqual(
      ["abvPercent"],
    );
  });
});

describe("drinkServingsSchema", () => {
  it("accepts an empty list", () => {
    expect(drinkServingsSchema.parse([])).toEqual([]);
  });

  it("keeps the list in order", () => {
    const parsed = drinkServingsSchema.parse([
      { type: "beer", quantity: 1 },
      { type: "coffee", quantity: 1 },
    ]);

    expect(parsed.map((serving) => serving.type)).toEqual(["beer", "coffee"]);
  });

  it(`accepts ${String(SERVINGS_PER_DAY_MAX)} servings and refuses one more`, () => {
    const one = { type: "coffee", quantity: 1 };

    expect(
      drinkServingsSchema.safeParse(
        Array.from({ length: SERVINGS_PER_DAY_MAX }, () => one),
      ).success,
    ).toBe(true);
    expect(
      drinkServingsSchema.safeParse(
        Array.from({ length: SERVINGS_PER_DAY_MAX + 1 }, () => one),
      ).success,
    ).toBe(false);
  });
});
