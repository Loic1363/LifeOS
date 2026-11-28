import type {
  DayFields,
  DrinkTimes as DrinkTimeTexts,
} from "@lifeos/contracts";
import type { ReplaceDayInput } from "../../application/day-log/replace-day.js";
import {
  ALCOHOLIC_DRINK_TYPES,
  type AlcoholicDrinkType,
} from "../../domain/day/drink-catalog.js";
import type { DrinkTimes } from "../../domain/day/drink-times.js";

function toDrinkTimes(texts: DrinkTimeTexts): DrinkTimes {
  const times = {} as Record<AlcoholicDrinkType, readonly Date[]>;
  for (const type of ALCOHOLIC_DRINK_TYPES) {
    times[type] = texts[type].map((text) => new Date(text));
  }
  return times;
}

export function toReplaceDayInput(
  date: string,
  fields: DayFields,
): ReplaceDayInput {
  return {
    date,
    weightKg: fields.weightKg,
    weightEstimated: fields.weightEstimated,
    drinks: fields.drinks.map((serving) => ({
      type: serving.type,
      sizeMl: serving.sizeMl,
      quantity: serving.quantity,
      abvPercent: serving.abvPercent,
    })),
    drinkTimes: toDrinkTimes(fields.drinkTimes),
    outings: fields.outings.map((outing) => ({
      description: outing.description,
      start: outing.start,
      end: outing.end,
      people: outing.people,
    })),
    mood: fields.mood,
    energy: fields.energy,
    memo: fields.memo,
  };
}
