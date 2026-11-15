import { describe, expect, it } from "vitest";
import {
  ALCOHOLIC_DRINK_TYPES,
  DRINK_CATALOG,
  DRINK_TYPES,
  VOLUME_DRINK_TYPES,
  type DrinkType,
  isDrinkType,
} from "./drink-catalog.js";
import {
  SERVINGS_PER_DAY_MAX,
  createDrinkServing,
  createDrinkServings,
} from "./drink-serving.js";

function serving(
  type: DrinkType,
  sizeMl: number | null = null,
  quantity = 1,
  abvPercent: number | null = null,
) {
  return createDrinkServing({ type, sizeMl, quantity, abvPercent }, [
    "drinks",
    "0",
  ]);
}

function messages(result: ReturnType<typeof serving>): readonly string[] {
  return result.ok ? [] : result.issues.map((issue) => issue.message);
}

function paths(result: ReturnType<typeof serving>): readonly string[][] {
  return result.ok ? [] : result.issues.map((issue) => [...issue.path]);
}

describe("the drink catalog", () => {
  it("holds the six types of the log", () => {
    expect(DRINK_TYPES).toEqual([
      "water",
      "coffee",
      "soda",
      "beer",
      "wine",
      "spirits",
    ]);
  });

  it("counts coffee in cups and everything else in volume", () => {
    expect(DRINK_CATALOG.coffee.measure).toBe("cups");
    expect(VOLUME_DRINK_TYPES).toEqual([
      "water",
      "soda",
      "beer",
      "wine",
      "spirits",
    ]);
  });

  it("marks beer, wine and spirits as alcoholic", () => {
    expect(ALCOHOLIC_DRINK_TYPES).toEqual(["beer", "wine", "spirits"]);
  });

  it.each([
    ["water", [250], 250],
    ["soda", [330, 250], 330],
    ["beer", [500, 330, 250], 500],
    ["wine", [125], 125],
    ["spirits", [40], 40],
  ] as const)(
    "gives %s its sizes and its default",
    (type, sizes, byDefault) => {
      expect(DRINK_CATALOG[type].sizesMl).toEqual(sizes);
      expect(DRINK_CATALOG[type].defaultSizeMl).toBe(byDefault);
    },
  );

  it.each([
    ["beer", 5],
    ["wine", 12],
    ["spirits", 40],
  ] as const)("gives %s a default ABV of %f per cent", (type, abv) => {
    expect(DRINK_CATALOG[type].defaultAbvPercent).toBe(abv);
  });

  it("gives no default ABV to water, coffee and soda", () => {
    expect(DRINK_CATALOG.water.defaultAbvPercent).toBeNull();
    expect(DRINK_CATALOG.coffee.defaultAbvPercent).toBeNull();
    expect(DRINK_CATALOG.soda.defaultAbvPercent).toBeNull();
  });

  it("recognizes its own type names and nothing else", () => {
    expect(isDrinkType("beer")).toBe(true);
    expect(isDrinkType("tea")).toBe(false);
  });
});

describe("the size of a serving", () => {
  it("takes the default size of its type when none is given", () => {
    expect(serving("beer")).toEqual({
      ok: true,
      value: { type: "beer", sizeMl: 500, quantity: 1, abvPercent: 5 },
    });
    expect(serving("soda")).toEqual({
      ok: true,
      value: { type: "soda", sizeMl: 330, quantity: 1, abvPercent: null },
    });
  });

  it.each([
    ["water", 250],
    ["soda", 330],
    ["soda", 250],
    ["beer", 500],
    ["beer", 330],
    ["beer", 250],
    ["wine", 125],
    ["spirits", 40],
  ] as const)("accepts %s at %i ml", (type, sizeMl) => {
    expect(serving(type, sizeMl).ok).toBe(true);
  });

  it.each([
    ["water", 330],
    ["soda", 500],
    ["beer", 400],
    ["wine", 250],
    ["spirits", 50],
    ["beer", 0],
  ] as const)("refuses %s at %i ml", (type, sizeMl) => {
    const result = serving(type, sizeMl);

    expect(result.ok).toBe(false);
    expect(paths(result)).toContainEqual(["drinks", "0", "sizeMl"]);
  });

  it("refuses a size on coffee and accepts coffee without one", () => {
    expect(messages(serving("coffee", 250))).toEqual([
      "coffee is counted in cups and takes no size",
    ]);
    expect(serving("coffee")).toEqual({
      ok: true,
      value: { type: "coffee", sizeMl: null, quantity: 1, abvPercent: null },
    });
  });
});

describe("the ABV of a serving", () => {
  it.each([
    ["beer", 5],
    ["wine", 12],
    ["spirits", 40],
  ] as const)("gives %s its default ABV when none is given", (type, abv) => {
    const result = serving(type);

    expect(result.ok && result.value.abvPercent).toBe(abv);
  });

  it("keeps the ABV it is given instead of the default", () => {
    const result = serving("beer", 330, 1, 8.5);

    expect(result.ok && result.value.abvPercent).toBe(8.5);
  });

  it.each([0.5, 5, 13.5, 70])("accepts an ABV of %f per cent", (abv) => {
    expect(serving("beer", 500, 1, abv).ok).toBe(true);
  });

  it.each([0, 0.4, 70.1, 100, 5.55])("refuses an ABV of %f per cent", (abv) => {
    const result = serving("beer", 500, 1, abv);

    expect(result.ok).toBe(false);
    expect(paths(result)).toContainEqual(["drinks", "0", "abvPercent"]);
  });

  it.each(["water", "coffee", "soda"] as const)(
    "refuses an ABV on %s",
    (type) => {
      expect(messages(serving(type, null, 1, 5))).toEqual([
        `${type} is not alcoholic and takes no ABV`,
      ]);
    },
  );
});

describe("the quantity of a serving", () => {
  it.each([1, 2, 50])("accepts a quantity of %i", (quantity) => {
    expect(serving("coffee", null, quantity).ok).toBe(true);
  });

  it.each([0, -1, 51, 2.5])("refuses a quantity of %f", (quantity) => {
    const result = serving("coffee", null, quantity);

    expect(result.ok).toBe(false);
    expect(paths(result)).toContainEqual(["drinks", "0", "quantity"]);
  });

  it("names the quantity and its bounds in the message", () => {
    expect(messages(serving("coffee", null, 51))).toEqual([
      "quantity must be a whole number between 1 and 50",
    ]);
  });
});

describe("createDrinkServing", () => {
  it("reports every broken rule of one serving at once", () => {
    const result = serving("coffee", 250, 0, 5);

    expect(paths(result)).toEqual([
      ["drinks", "0", "sizeMl"],
      ["drinks", "0", "abvPercent"],
      ["drinks", "0", "quantity"],
    ]);
  });
});

describe("createDrinkServings", () => {
  it("keeps the list in order and applies every default", () => {
    const result = createDrinkServings(
      [
        { type: "beer", sizeMl: null, quantity: 3, abvPercent: null },
        { type: "coffee", sizeMl: null, quantity: 2, abvPercent: null },
      ],
      ["drinks"],
    );

    expect(result).toEqual({
      ok: true,
      value: [
        { type: "beer", sizeMl: 500, quantity: 3, abvPercent: 5 },
        { type: "coffee", sizeMl: null, quantity: 2, abvPercent: null },
      ],
    });
  });

  it("accepts an empty list", () => {
    expect(createDrinkServings([], ["drinks"])).toEqual({
      ok: true,
      value: [],
    });
  });

  it("points at the serving that is wrong by its position", () => {
    const result = createDrinkServings(
      [
        { type: "beer", sizeMl: 500, quantity: 1, abvPercent: null },
        { type: "wine", sizeMl: 250, quantity: 1, abvPercent: null },
      ],
      ["drinks"],
    );

    expect(result.ok).toBe(false);
    expect(
      result.ok ? [] : result.issues.map((issue) => [...issue.path]),
    ).toEqual([["drinks", "1", "sizeMl"]]);
  });

  it(`accepts ${String(SERVINGS_PER_DAY_MAX)} servings and refuses one more`, () => {
    const one = {
      type: "coffee",
      sizeMl: null,
      quantity: 1,
      abvPercent: null,
    } as const;

    expect(
      createDrinkServings(
        Array.from({ length: SERVINGS_PER_DAY_MAX }, () => one),
        ["drinks"],
      ).ok,
    ).toBe(true);
    expect(
      createDrinkServings(
        Array.from({ length: SERVINGS_PER_DAY_MAX + 1 }, () => one),
        ["drinks"],
      ),
    ).toEqual({
      ok: false,
      issues: [
        { path: ["drinks"], message: "a day holds at most 100 servings" },
      ],
    });
  });
});
