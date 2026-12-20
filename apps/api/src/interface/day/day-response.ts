import {
  type DayRangeResponse,
  type DayResponse,
  type DefaultDayResponse,
  type StreakResponse,
  dayRangeResponseSchema,
  dayResponseSchema,
  defaultDayResponseSchema,
  streakResponseSchema,
} from "@lifeos/contracts";
import type { DayView } from "../../application/day-log/day-view.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { DayLog } from "../../domain/day/day-log.js";
import { ALCOHOLIC_DRINK_TYPES } from "../../domain/day/drink-catalog.js";
import {
  type Outing,
  outingEndText,
  outingEndsNextDay,
  outingStartText,
} from "../../domain/day/outing.js";
import type { Streak } from "../../domain/day/streak.js";
import { quantityValue } from "../precision/response-precision.js";

function outingFields(outing: Outing): unknown {
  return {
    description: outing.description,
    start: outingStartText(outing),
    end: outingEndText(outing),
    endsNextDay: outingEndsNextDay(outing),
    people: outing.people,
  };
}

function servingFields(day: DayLog): unknown[] {
  return day.drinks.map((serving) => ({
    type: serving.type,
    sizeMl: serving.sizeMl,
    quantity: serving.quantity,
    abvPercent: serving.abvPercent,
  }));
}

function drinkTimeFields(day: DayLog): unknown {
  return Object.fromEntries(
    ALCOHOLIC_DRINK_TYPES.map((type) => [
      type,
      day.drinkTimes[type].map((instant) => instant.toISOString()),
    ]),
  );
}

export function toDayResponse(view: DayView): DayResponse {
  return dayResponseSchema.parse({
    date: formatCalendarDate(view.day.date),
    weightKg: view.day.weightKg,
    weightEstimated: view.day.weightEstimated,
    drinks: servingFields(view.day),
    drinkTimes: drinkTimeFields(view.day),
    outings: view.day.outings.map(outingFields),
    mood: view.day.mood,
    energy: view.day.energy,
    memo: view.day.memo,
    logged: view.logged,
    totals: {
      volumeMlByType: view.totals.volumeMlByType,
      coffeeCups: view.totals.coffeeCups,
      alcoholicDrinks: view.totals.alcoholicDrinks,
      alcoholicDrinksByType: view.totals.alcoholicDrinksByType,
      alcoholGrams: quantityValue(view.totals.alcoholGrams),
      alcoholUnits: quantityValue(view.totals.alcoholUnits),
      drinksKcal: quantityValue(view.totals.drinksKcal),
      drinksBodyWeightKg: quantityValue(view.totals.drinksBodyWeightKg),
      alcoholicKcal: quantityValue(view.totals.alcoholicKcal),
      sugaryKcal: quantityValue(view.totals.sugaryKcal),
    },
  });
}

function daySummaryFields(view: DayView): unknown {
  return {
    date: formatCalendarDate(view.day.date),
    logged: view.logged,
    weightKg: view.day.weightKg,
    weightEstimated: view.day.weightEstimated,
    mood: view.day.mood,
    energy: view.day.energy,
    outings: view.day.outings.map(outingFields),
    alcoholicDrinks: view.totals.alcoholicDrinks,
    alcoholUnits: quantityValue(view.totals.alcoholUnits),
    coffeeCups: view.totals.coffeeCups,
    waterMl: view.totals.volumeMlByType.water,
    sodaMl: view.totals.volumeMlByType.soda,
    alcoholicKcal: quantityValue(view.totals.alcoholicKcal),
    sugaryKcal: quantityValue(view.totals.sugaryKcal),
    hasMemo: view.day.memo !== null,
  };
}

export function toDayRangeResponse(
  views: readonly DayView[],
): DayRangeResponse {
  return dayRangeResponseSchema.parse({ days: views.map(daySummaryFields) });
}

export function toStreakResponse(streak: Streak): StreakResponse {
  return streakResponseSchema.parse(streak);
}

export function toDefaultDayResponse(date: CalendarDate): DefaultDayResponse {
  return defaultDayResponseSchema.parse({ date: formatCalendarDate(date) });
}
