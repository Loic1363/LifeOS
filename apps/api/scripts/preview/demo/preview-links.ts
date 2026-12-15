import type { ReplaceDayInput } from "../../../src/application/day-log/replace-day.ts";

export const SCORE_LOST_PER_DRINK = 6;
export const ENERGY_LOST_AFTER_DRINKS = 1.4;
export const MINUTES_LOST_PER_COFFEE = 14;

const USUAL_COFFEES = 2;
const ALCOHOLIC_TYPES: readonly string[] = ["beer", "wine", "spirits"];

type LoggedDrinks = Pick<ReplaceDayInput, "drinks">;

function quantityOf(
  day: LoggedDrinks | undefined,
  counts: (type: string) => boolean,
): number {
  return (day?.drinks ?? [])
    .filter((serving) => counts(serving.type))
    .reduce((total, serving) => total + serving.quantity, 0);
}

function alcoholicDrinksOf(day: LoggedDrinks | undefined): number {
  return quantityOf(day, (type) => ALCOHOLIC_TYPES.includes(type));
}

export function sleepScoreLostAfter(day: LoggedDrinks | undefined): number {
  return alcoholicDrinksOf(day) * SCORE_LOST_PER_DRINK;
}

export function energyLostAfter(day: LoggedDrinks | undefined): number {
  return alcoholicDrinksOf(day) > 0 ? ENERGY_LOST_AFTER_DRINKS : 0;
}

export function minutesSleptAfter(day: LoggedDrinks | undefined): number {
  return day === undefined
    ? 0
    : (USUAL_COFFEES - quantityOf(day, (type) => type === "coffee")) *
        MINUTES_LOST_PER_COFFEE;
}
