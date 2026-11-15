import type { CalendarDate } from "../src/domain/calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../src/domain/day/day-log.js";
import type { DrinkServing } from "../src/domain/day/drink-serving.js";

export const ONE_BEER: DrinkServing = {
  type: "beer",
  sizeMl: 500,
  quantity: 1,
  abvPercent: 5,
};

export function beers(quantity: number): DrinkServing {
  return { ...ONE_BEER, quantity };
}

export function soberDay(date: CalendarDate): DayLog {
  return { ...emptyDayLog(date), mood: 4 };
}

export function drinkingDay(date: CalendarDate, quantity = 1): DayLog {
  return { ...emptyDayLog(date), drinks: [beers(quantity)] };
}

export function outingDay(date: CalendarDate, outings = 1): DayLog {
  return {
    ...emptyDayLog(date),
    outings: Array.from({ length: outings }, () => ({
      description: "Dinner with friends",
      startMinute: null,
      endMinute: null,
      people: [],
    })),
  };
}

export function weighedDay(date: CalendarDate, weightKg: number): DayLog {
  return { ...emptyDayLog(date), weightKg };
}
