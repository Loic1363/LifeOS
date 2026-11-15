import { drinkDefinition } from "./drink-catalog.js";
import type { DrinkServing } from "./drink-serving.js";

export const KCAL_PER_KG_BODY_WEIGHT = 7700;

const MILLILITRES_PER_ENERGY_REFERENCE = 100;

export function servingKcal(serving: DrinkServing): number {
  const definition = drinkDefinition(serving.type);
  if (definition.kcalPerCup !== null) {
    return definition.kcalPerCup * serving.quantity;
  }
  if (definition.kcalPer100Ml === null || serving.sizeMl === null) {
    return 0;
  }
  return (
    (serving.sizeMl * serving.quantity * definition.kcalPer100Ml) /
    MILLILITRES_PER_ENERGY_REFERENCE
  );
}

export function drinksKcal(drinks: readonly DrinkServing[]): number {
  return drinks.reduce((kcal, serving) => kcal + servingKcal(serving), 0);
}

export function bodyWeightKgOf(kcal: number): number {
  return kcal / KCAL_PER_KG_BODY_WEIGHT;
}
