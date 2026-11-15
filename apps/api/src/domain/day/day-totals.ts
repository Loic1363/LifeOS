import {
  ALCOHOLIC_DRINK_TYPES,
  type AlcoholicDrinkType,
  type VolumeDrinkType,
  VOLUME_DRINK_TYPES,
  drinkDefinition,
} from "./drink-catalog.js";
import { bodyWeightKgOf, drinksKcal, servingKcal } from "./drink-energy.js";
import type { DrinkServing } from "./drink-serving.js";

export const ALCOHOL_DENSITY_GRAMS_PER_ML = 0.789;
export const GRAMS_PER_ALCOHOL_UNIT = 10;

export type VolumeMlByType = Readonly<Record<VolumeDrinkType, number>>;

export type AlcoholicDrinksByType = Readonly<
  Record<AlcoholicDrinkType, number>
>;

export interface DayTotals {
  readonly volumeMlByType: VolumeMlByType;
  readonly coffeeCups: number;
  readonly alcoholicDrinks: number;
  readonly alcoholicDrinksByType: AlcoholicDrinksByType;
  readonly alcoholGrams: number;
  readonly alcoholUnits: number;
  readonly drinksKcal: number;
  readonly drinksBodyWeightKg: number;
  readonly alcoholicKcal: number;
  readonly sugaryKcal: number;
}

function emptyVolumes(): Record<VolumeDrinkType, number> {
  const volumes = {} as Record<VolumeDrinkType, number>;
  for (const type of VOLUME_DRINK_TYPES) {
    volumes[type] = 0;
  }
  return volumes;
}

export function volumeMlByType(
  drinks: readonly DrinkServing[],
): VolumeMlByType {
  const volumes = emptyVolumes();
  for (const serving of drinks) {
    if (serving.type === "coffee" || serving.sizeMl === null) {
      continue;
    }
    volumes[serving.type] += serving.sizeMl * serving.quantity;
  }
  return volumes;
}

export function coffeeCups(drinks: readonly DrinkServing[]): number {
  return drinks
    .filter((serving) => serving.type === "coffee")
    .reduce((cups, serving) => cups + serving.quantity, 0);
}

export function servingAlcoholGrams(serving: DrinkServing): number {
  if (
    !drinkDefinition(serving.type).alcoholic ||
    serving.sizeMl === null ||
    serving.abvPercent === null
  ) {
    return 0;
  }
  return (
    ((serving.sizeMl * serving.quantity * serving.abvPercent) / 100) *
    ALCOHOL_DENSITY_GRAMS_PER_ML
  );
}

export function alcoholGrams(drinks: readonly DrinkServing[]): number {
  return drinks.reduce(
    (grams, serving) => grams + servingAlcoholGrams(serving),
    0,
  );
}

export function containsAlcohol(serving: DrinkServing): boolean {
  return servingAlcoholGrams(serving) > 0;
}

export function alcoholicKcal(drinks: readonly DrinkServing[]): number {
  return drinks
    .filter(containsAlcohol)
    .reduce((kcal, serving) => kcal + servingKcal(serving), 0);
}

export function sugaryKcal(drinks: readonly DrinkServing[]): number {
  return drinks
    .filter((serving) => !containsAlcohol(serving))
    .reduce((kcal, serving) => kcal + servingKcal(serving), 0);
}

export function alcoholicDrinks(drinks: readonly DrinkServing[]): number {
  return drinks
    .filter(containsAlcohol)
    .reduce((count, serving) => count + serving.quantity, 0);
}

export function alcoholicDrinksByType(
  drinks: readonly DrinkServing[],
): AlcoholicDrinksByType {
  const counts = {} as Record<AlcoholicDrinkType, number>;
  for (const type of ALCOHOLIC_DRINK_TYPES) {
    counts[type] = alcoholicDrinks(
      drinks.filter((serving) => serving.type === type),
    );
  }
  return counts;
}

export function beerMl(drinks: readonly DrinkServing[]): number {
  return volumeMlByType(drinks).beer;
}

export function alcoholUnits(drinks: readonly DrinkServing[]): number {
  return alcoholGrams(drinks) / GRAMS_PER_ALCOHOL_UNIT;
}

export function dayTotals(drinks: readonly DrinkServing[]): DayTotals {
  const kcal = drinksKcal(drinks);
  return {
    volumeMlByType: volumeMlByType(drinks),
    coffeeCups: coffeeCups(drinks),
    alcoholicDrinks: alcoholicDrinks(drinks),
    alcoholicDrinksByType: alcoholicDrinksByType(drinks),
    alcoholGrams: alcoholGrams(drinks),
    alcoholUnits: alcoholUnits(drinks),
    drinksKcal: kcal,
    drinksBodyWeightKg: bodyWeightKgOf(kcal),
    alcoholicKcal: alcoholicKcal(drinks),
    sugaryKcal: sugaryKcal(drinks),
  };
}
