import {
  type CalendarDate,
  addDays,
  daysBetween,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import { WEIGHT_KG_MAX, WEIGHT_KG_MIN } from "../day/day-fields.js";
import { fnv1a } from "../numbers/fnv1a.js";
import { createSeededRandom } from "../numbers/seeded-random.js";
import type { LoggedWeight } from "./logged-weight.js";
import { DAILY_NOISE_KG, onScale } from "./weight-fluctuation.js";

export const EDGE_TAPER_DAYS = 3;

const SEED_SEPARATOR = ":";
const SEED_DECIMALS = 2;

export interface WeightCompletion {
  readonly anchor: LoggedWeight | null;
  readonly today: LoggedWeight;
  readonly estimates: readonly LoggedWeight[];
}

export function missingDayCount(
  anchor: LoggedWeight | null,
  today: CalendarDate,
): number {
  return anchor === null ? 0 : Math.max(0, daysBetween(anchor.date, today) - 1);
}

function seedOf(anchor: LoggedWeight, today: LoggedWeight): number {
  return fnv1a(
    [
      formatCalendarDate(anchor.date),
      anchor.weightKg.toFixed(SEED_DECIMALS),
      formatCalendarDate(today.date),
      today.weightKg.toFixed(SEED_DECIMALS),
    ].join(SEED_SEPARATOR),
  );
}

function edgeTaper(index: number, span: number): number {
  return Math.min(1, index / EDGE_TAPER_DAYS, (span - index) / EDGE_TAPER_DAYS);
}

function withinScale(weightKg: number): number {
  return Math.min(WEIGHT_KG_MAX, Math.max(WEIGHT_KG_MIN, onScale(weightKg)));
}

export function estimatedWeights(
  anchor: LoggedWeight,
  today: LoggedWeight,
): readonly LoggedWeight[] {
  const span = daysBetween(anchor.date, today.date);
  if (span <= 1) {
    return [];
  }
  const random = createSeededRandom(seedOf(anchor, today));
  const estimates: LoggedWeight[] = [];
  for (let index = 1; index < span; index += 1) {
    const onPath =
      anchor.weightKg + ((today.weightKg - anchor.weightKg) * index) / span;
    const noise =
      random.between(-DAILY_NOISE_KG, DAILY_NOISE_KG) * edgeTaper(index, span);
    estimates.push({
      date: addDays(anchor.date, index),
      weightKg: withinScale(onPath + noise),
    });
  }
  return estimates;
}

export function completeWeights(
  anchor: LoggedWeight | null,
  today: LoggedWeight,
): WeightCompletion {
  return {
    anchor,
    today,
    estimates: anchor === null ? [] : estimatedWeights(anchor, today),
  };
}
