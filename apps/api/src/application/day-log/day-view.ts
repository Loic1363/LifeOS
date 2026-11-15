import { type DayLog, isLogged } from "../../domain/day/day-log.js";
import { type DayTotals, dayTotals } from "../../domain/day/day-totals.js";

export interface DayView {
  readonly day: DayLog;
  readonly logged: boolean;
  readonly totals: DayTotals;
}

export function toDayView(day: DayLog): DayView {
  return { day, logged: isLogged(day), totals: dayTotals(day.drinks) };
}
