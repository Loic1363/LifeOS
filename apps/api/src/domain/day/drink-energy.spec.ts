import { describe, expect, it } from "vitest";
import { DRINK_CATALOG } from "./drink-catalog.js";
import {
  KCAL_PER_KG_BODY_WEIGHT,
  bodyWeightKgOf,
  drinksKcal,
  servingKcal,
} from "./drink-energy.js";
import type { DrinkServing } from "./drink-serving.js";

function serving(
  type: DrinkServing["type"],
  sizeMl: number | null,
  quantity: number,
): DrinkServing {
  return { type, sizeMl, quantity, abvPercent: null };
}

describe("the default energy of each drink", () => {
  it("is given in kcal per 100 ml for the drinks measured by volume", () => {
    expect(DRINK_CATALOG.water.kcalPer100Ml).toBe(0);
    expect(DRINK_CATALOG.soda.kcalPer100Ml).toBe(42.4);
    expect(DRINK_CATALOG.beer.kcalPer100Ml).toBe(43);
    expect(DRINK_CATALOG.wine.kcalPer100Ml).toBe(68);
    expect(DRINK_CATALOG.spirits.kcalPer100Ml).toBe(237.5);
  });

  it("is given per cup for coffee, and is zero", () => {
    expect(DRINK_CATALOG.coffee.kcalPer100Ml).toBeNull();
    expect(DRINK_CATALOG.coffee.kcalPerCup).toBe(0);
  });
});

describe("servingKcal", () => {
  it("follows the volume of the serving", () => {
    expect(servingKcal(serving("beer", 500, 1))).toBeCloseTo(215, 9);
    expect(servingKcal(serving("beer", 330, 2))).toBeCloseTo(283.8, 9);
    expect(servingKcal(serving("soda", 330, 1))).toBeCloseTo(139.92, 9);
    expect(servingKcal(serving("wine", 125, 2))).toBeCloseTo(170, 9);
    expect(servingKcal(serving("spirits", 40, 1))).toBeCloseTo(95, 9);
  });

  it("is zero for water and for coffee", () => {
    expect(servingKcal(serving("water", 250, 8))).toBe(0);
    expect(servingKcal(serving("coffee", null, 5))).toBe(0);
  });
});

describe("drinksKcal", () => {
  it("adds up every serving", () => {
    expect(
      drinksKcal([
        serving("beer", 500, 3),
        serving("wine", 125, 2),
        serving("coffee", null, 2),
      ]),
    ).toBeCloseTo(815, 9);
  });

  it("is zero without a drink", () => {
    expect(drinksKcal([])).toBe(0);
  });
});

describe("bodyWeightKgOf", () => {
  it("counts 7700 kcal per kilogram", () => {
    expect(KCAL_PER_KG_BODY_WEIGHT).toBe(7700);
    expect(bodyWeightKgOf(7700)).toBe(1);
    expect(bodyWeightKgOf(0)).toBe(0);
  });

  it("turns 1760 kcal into 0.2286 kg", () => {
    expect(bodyWeightKgOf(1760)).toBeCloseTo(0.2286, 4);
    expect(bodyWeightKgOf(1760).toFixed(4)).toBe("0.2286");
  });
});
