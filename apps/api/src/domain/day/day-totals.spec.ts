import { describe, expect, it } from "vitest";
import type { DrinkServing } from "./drink-serving.js";
import {
  ALCOHOL_DENSITY_GRAMS_PER_ML,
  GRAMS_PER_ALCOHOL_UNIT,
  alcoholGrams,
  alcoholUnits,
  alcoholicDrinks,
  alcoholicDrinksByType,
  alcoholicKcal,
  beerMl,
  coffeeCups,
  containsAlcohol,
  dayTotals,
  servingAlcoholGrams,
  sugaryKcal,
  volumeMlByType,
} from "./day-totals.js";

const NO_VOLUME = { water: 0, soda: 0, beer: 0, wine: 0, spirits: 0 };

const THREE_BEERS: DrinkServing = {
  type: "beer",
  sizeMl: 500,
  quantity: 3,
  abvPercent: 5,
};

const TWO_WINES: DrinkServing = {
  type: "wine",
  sizeMl: 125,
  quantity: 2,
  abvPercent: 13.5,
};

const TWO_COFFEES: DrinkServing = {
  type: "coffee",
  sizeMl: null,
  quantity: 2,
  abvPercent: null,
};

const ONE_SODA: DrinkServing = {
  type: "soda",
  sizeMl: 330,
  quantity: 1,
  abvPercent: null,
};

describe("the Belgian standard drink", () => {
  it("is 10 g of pure alcohol, at a density of 0.789 g per ml", () => {
    expect(GRAMS_PER_ALCOHOL_UNIT).toBe(10);
    expect(ALCOHOL_DENSITY_GRAMS_PER_ML).toBe(0.789);
  });
});

describe("volumeMlByType", () => {
  it("is empty for a day without a drink", () => {
    expect(volumeMlByType([])).toEqual(NO_VOLUME);
  });

  it("multiplies each size by its quantity", () => {
    expect(volumeMlByType([THREE_BEERS, TWO_WINES])).toEqual({
      ...NO_VOLUME,
      beer: 1500,
      wine: 250,
    });
  });

  it("adds up two servings of the same type at different sizes", () => {
    expect(
      volumeMlByType([
        { type: "soda", sizeMl: 330, quantity: 2, abvPercent: null },
        { type: "soda", sizeMl: 250, quantity: 1, abvPercent: null },
      ]),
    ).toEqual({ ...NO_VOLUME, soda: 910 });
  });

  it("leaves coffee out, because coffee is counted in cups", () => {
    expect(volumeMlByType([TWO_COFFEES])).toEqual(NO_VOLUME);
  });
});

describe("coffeeCups", () => {
  it("counts the cups and nothing else", () => {
    expect(coffeeCups([TWO_COFFEES, THREE_BEERS])).toBe(2);
    expect(coffeeCups([TWO_COFFEES, TWO_COFFEES])).toBe(4);
    expect(coffeeCups([THREE_BEERS])).toBe(0);
    expect(coffeeCups([])).toBe(0);
  });
});

describe("alcoholGrams", () => {
  it("is zero for a day without alcohol", () => {
    expect(alcoholGrams([])).toBe(0);
    expect(alcoholGrams([TWO_COFFEES])).toBe(0);
    expect(
      alcoholGrams([
        { type: "water", sizeMl: 250, quantity: 4, abvPercent: null },
      ]),
    ).toBe(0);
  });

  it("follows volume times ABV times the density of alcohol", () => {
    expect(servingAlcoholGrams(THREE_BEERS)).toBeCloseTo(59.175, 9);
    expect(servingAlcoholGrams(TWO_WINES)).toBeCloseTo(26.62875, 9);
  });

  it("adds up every alcoholic serving of the day", () => {
    expect(alcoholGrams([THREE_BEERS, TWO_WINES, TWO_COFFEES])).toBeCloseTo(
      85.80375,
      9,
    );
  });

  it("counts a single 40 ml serving of spirits at 40 per cent", () => {
    expect(
      servingAlcoholGrams({
        type: "spirits",
        sizeMl: 40,
        quantity: 1,
        abvPercent: 40,
      }),
    ).toBeCloseTo(12.624, 9);
  });
});

describe("alcoholUnits", () => {
  it("is the grams of alcohol divided by ten", () => {
    expect(alcoholUnits([THREE_BEERS])).toBeCloseTo(5.9175, 9);
    expect(alcoholUnits([THREE_BEERS, TWO_WINES])).toBeCloseTo(8.580375, 9);
  });

  it("keeps the full precision of the computation", () => {
    expect(alcoholUnits([TWO_WINES])).not.toBe(2.7);
    expect(alcoholUnits([TWO_WINES])).toBeCloseTo(2.662875, 9);
  });

  it("is zero for a day without alcohol", () => {
    expect(alcoholUnits([])).toBe(0);
  });
});

describe("dayTotals", () => {
  it("gathers the volumes, the cups and the alcohol of a day", () => {
    const totals = dayTotals([THREE_BEERS, TWO_WINES, TWO_COFFEES]);

    expect(totals.volumeMlByType).toEqual({
      ...NO_VOLUME,
      beer: 1500,
      wine: 250,
    });
    expect(totals.coffeeCups).toBe(2);
    expect(totals.alcoholGrams).toBeCloseTo(85.80375, 9);
    expect(totals.alcoholUnits).toBeCloseTo(8.580375, 9);
  });

  it("gathers the energy of the drinks and its equivalent body weight", () => {
    const totals = dayTotals([THREE_BEERS, TWO_WINES, TWO_COFFEES]);

    expect(totals.drinksKcal).toBeCloseTo(815, 9);
    expect(totals.drinksBodyWeightKg).toBeCloseTo(815 / 7700, 12);
  });

  it("counts the energy of the servings containing alcohol apart", () => {
    const totals = dayTotals([THREE_BEERS, ONE_SODA, TWO_COFFEES]);

    expect(totals.alcoholicKcal).toBeCloseTo(645, 9);
    expect(totals.drinksKcal).toBeCloseTo(645 + 139.92, 9);
  });

  it("counts the drinks and the energy of sugary drinks", () => {
    const totals = dayTotals([THREE_BEERS, TWO_WINES, ONE_SODA, TWO_COFFEES]);

    expect(totals.alcoholicDrinks).toBe(5);
    expect(totals.alcoholicDrinksByType).toEqual({
      beer: 3,
      wine: 2,
      spirits: 0,
    });
    expect(totals.sugaryKcal).toBeCloseTo(139.92, 9);
    expect(totals.alcoholicKcal + totals.sugaryKcal).toBeCloseTo(
      totals.drinksKcal,
      9,
    );
  });

  it("is all zeros for a day without a drink", () => {
    expect(dayTotals([])).toEqual({
      volumeMlByType: NO_VOLUME,
      coffeeCups: 0,
      alcoholicDrinks: 0,
      alcoholicDrinksByType: { beer: 0, wine: 0, spirits: 0 },
      alcoholGrams: 0,
      alcoholUnits: 0,
      drinksKcal: 0,
      drinksBodyWeightKg: 0,
      alcoholicKcal: 0,
      sugaryKcal: 0,
    });
  });
});

describe("alcoholicDrinks", () => {
  it("counts one drink per alcoholic serving, whatever its size", () => {
    const smallBeer: DrinkServing = {
      ...THREE_BEERS,
      sizeMl: 250,
      quantity: 1,
    };
    const shot: DrinkServing = {
      type: "spirits",
      sizeMl: 40,
      quantity: 2,
      abvPercent: 40,
    };

    expect(alcoholicDrinks([THREE_BEERS, smallBeer, TWO_WINES, shot])).toBe(8);
    expect(
      alcoholicDrinksByType([THREE_BEERS, smallBeer, TWO_WINES, shot]),
    ).toEqual({ beer: 4, wine: 2, spirits: 2 });
  });

  it("leaves water, coffee and soda out", () => {
    expect(alcoholicDrinks([ONE_SODA, TWO_COFFEES])).toBe(0);
    expect(alcoholicDrinks([])).toBe(0);
  });
});

describe("beerMl", () => {
  it("is the volume of beer only", () => {
    expect(beerMl([THREE_BEERS, TWO_WINES, ONE_SODA])).toBe(1500);
    expect(beerMl([TWO_WINES])).toBe(0);
  });
});

describe("sugaryKcal", () => {
  it("is the energy of the servings without alcohol", () => {
    expect(sugaryKcal([THREE_BEERS, ONE_SODA, TWO_COFFEES])).toBeCloseTo(
      139.92,
      9,
    );
  });

  it("is zero for water and coffee", () => {
    const water: DrinkServing = {
      type: "water",
      sizeMl: 250,
      quantity: 6,
      abvPercent: null,
    };

    expect(sugaryKcal([water, TWO_COFFEES])).toBe(0);
  });
});

describe("alcoholicKcal", () => {
  it("adds the energy of beer, wine and spirits only", () => {
    expect(alcoholicKcal([THREE_BEERS, TWO_WINES, ONE_SODA])).toBeCloseTo(
      815,
      9,
    );
  });

  it("is zero without alcohol", () => {
    expect(alcoholicKcal([ONE_SODA, TWO_COFFEES])).toBe(0);
  });
});

describe("containsAlcohol", () => {
  it("is true for a serving with alcohol and false otherwise", () => {
    expect(containsAlcohol(THREE_BEERS)).toBe(true);
    expect(containsAlcohol(ONE_SODA)).toBe(false);
    expect(containsAlcohol(TWO_COFFEES)).toBe(false);
  });
});
