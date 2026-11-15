import {
  type DrinkStatisticsResponse,
  drinkStatisticsResponseSchema,
} from "@lifeos/contracts";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  DateSpan,
  DrinkStatistics,
} from "../../domain/day/drink-statistics.js";
import {
  optionalQuantityValue,
  quantityValue,
} from "../precision/response-precision.js";

function spanFields(span: DateSpan): { from: string; to: string } {
  return {
    from: formatCalendarDate(span.from),
    to: formatCalendarDate(span.to),
  };
}

export function toDrinkStatisticsResponse(
  statistics: DrinkStatistics,
): DrinkStatisticsResponse {
  const { lastAlcoholicDrink, month, previousMonth, changes } = statistics;
  const beer = statistics.beerSinceNewYear;
  return drinkStatisticsResponseSchema.parse({
    date: formatCalendarDate(statistics.date),
    lastAlcoholicDrink:
      lastAlcoholicDrink === null
        ? null
        : {
            date: formatCalendarDate(lastAlcoholicDrink.date),
            daysSince: lastAlcoholicDrink.daysSince,
          },
    month: {
      ...spanFields(month.span),
      loggedDays: month.loggedDays,
      alcoholFreeDays: month.alcoholFreeDays,
      alcoholicDrinks: month.alcoholicDrinks,
      alcoholUnits: quantityValue(month.alcoholUnits),
      alcoholicKcal: quantityValue(month.alcoholicKcal),
      alcoholicBodyWeightKg: quantityValue(month.alcoholicBodyWeightKg),
      sugaryKcal: quantityValue(month.sugaryKcal),
      sugaryBodyWeightKg: quantityValue(month.sugaryBodyWeightKg),
    },
    previousMonth: {
      ...spanFields(previousMonth.span),
      alcoholicDrinks: previousMonth.alcoholicDrinks,
      alcoholUnits: quantityValue(previousMonth.alcoholUnits),
    },
    changes: {
      alcoholicDrinks: changes.alcoholicDrinks,
      alcoholicDrinksFraction: optionalQuantityValue(
        changes.alcoholicDrinksFraction,
      ),
      alcoholUnits: quantityValue(changes.alcoholUnits),
      alcoholUnitsFraction: optionalQuantityValue(changes.alcoholUnitsFraction),
    },
    beerSinceNewYear: {
      ...spanFields(beer.span),
      kcal: quantityValue(beer.kcal),
      bodyWeightKg: quantityValue(beer.bodyWeightKg),
    },
    weightImpact: statistics.weightImpact,
  });
}
