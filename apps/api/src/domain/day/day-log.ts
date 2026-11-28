import type { CalendarDate } from "../calendar/calendar-date.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import {
  normalizeMemo,
  validateScore,
  validateWeightKg,
} from "./day-fields.js";
import {
  type DrinkServing,
  type DrinkServingDraft,
  createDrinkServings,
} from "./drink-serving.js";
import {
  type DrinkTimes,
  NO_DRINK_TIMES,
  createDrinkTimes,
} from "./drink-times.js";
import { type Outing, type OutingDraft, createOutings } from "./outing.js";

export interface DayLog {
  readonly date: CalendarDate;
  readonly weightKg: number | null;
  readonly weightEstimated: boolean;
  readonly drinks: readonly DrinkServing[];
  readonly drinkTimes: DrinkTimes;
  readonly outings: readonly Outing[];
  readonly mood: number | null;
  readonly energy: number | null;
  readonly memo: string | null;
}

export interface DayLogDraft {
  readonly date: CalendarDate;
  readonly weightKg: number | null;
  readonly weightEstimated?: boolean;
  readonly drinks: readonly DrinkServingDraft[];
  readonly drinkTimes: DrinkTimes;
  readonly outings: readonly OutingDraft[];
  readonly mood: number | null;
  readonly energy: number | null;
  readonly memo: string | null;
}

const NO_DRINKS: readonly DrinkServing[] = [];
const NO_OUTINGS: readonly Outing[] = [];

export function emptyDayLog(date: CalendarDate): DayLog {
  return {
    date,
    weightKg: null,
    weightEstimated: false,
    drinks: [],
    drinkTimes: NO_DRINK_TIMES,
    outings: NO_OUTINGS,
    mood: null,
    energy: null,
    memo: null,
  };
}

export function createDayLog(draft: DayLogDraft, now: Date): Validated<DayLog> {
  const collector = new IssueCollector();
  const weightKg = collector.take(
    validateWeightKg(draft.weightKg, ["weightKg"]),
    null,
  );
  const drinks = collector.take(
    createDrinkServings(draft.drinks, ["drinks"]),
    NO_DRINKS,
  );
  const drinkTimes = collector.take(
    createDrinkTimes(draft.drinkTimes, { date: draft.date, drinks, now }, [
      "drinkTimes",
    ]),
    NO_DRINK_TIMES,
  );
  const outings = collector.take(
    createOutings(draft.outings, ["outings"]),
    NO_OUTINGS,
  );
  const mood = collector.take(validateScore(draft.mood, ["mood"]), null);
  const energy = collector.take(validateScore(draft.energy, ["energy"]), null);
  const memo = collector.take(normalizeMemo(draft.memo, ["memo"]), null);
  return collector.result(() => ({
    date: draft.date,
    weightKg,
    weightEstimated: draft.weightEstimated === true && weightKg !== null,
    drinks,
    drinkTimes,
    outings,
    mood,
    energy,
    memo,
  }));
}

export function hasRealWeight(day: DayLog): boolean {
  return day.weightKg !== null && !day.weightEstimated;
}

export function holdsAnything(day: DayLog): boolean {
  return day.weightKg !== null || isLogged(day);
}

export function isLogged(day: DayLog): boolean {
  return (
    hasRealWeight(day) ||
    day.drinks.length > 0 ||
    day.outings.length > 0 ||
    day.mood !== null ||
    day.energy !== null ||
    day.memo !== null
  );
}
