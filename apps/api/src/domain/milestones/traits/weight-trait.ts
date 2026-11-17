import {
  type CalendarDate,
  compareCalendarDates,
} from "../../calendar/calendar-date.js";
import type { Goals } from "../../goals/goals.js";
import type { LoggedWeight } from "../../weight/logged-weight.js";
import { NO_DATA, NO_TARGET, type TraitReading, measured } from "./trait.js";
import { isInside, windowOfWeeks } from "./trait-window.js";

export const WEIGHT_WINDOW_WEEKS = 1;
export const WEIGHT_MIDDLE_FROM_SHARE = 1 / 3;
export const WEIGHT_LEAN_FROM_SHARE = 2 / 3;

export interface WeightJourneyEnds {
  readonly referenceKg: number;
  readonly targetKg: number;
}

function earliestOf(weights: readonly LoggedWeight[]): LoggedWeight | null {
  return weights.reduce<LoggedWeight | null>(
    (earliest, weight) =>
      earliest === null || compareCalendarDates(weight.date, earliest.date) < 0
        ? weight
        : earliest,
    null,
  );
}

function furtherFrom(
  targetKg: number,
  candidates: readonly (number | null)[],
): number | null {
  return candidates.reduce<number | null>((furthest, candidate) => {
    if (candidate === null) {
      return furthest;
    }
    return furthest === null ||
      Math.abs(candidate - targetKg) > Math.abs(furthest - targetKg)
      ? candidate
      : furthest;
  }, null);
}

export function weightJourneyEnds(
  weights: readonly LoggedWeight[],
  goals: Goals,
): WeightJourneyEnds | null {
  const targetKg = goals.targetWeightKg;
  if (targetKg === null) {
    return null;
  }
  const referenceKg = furtherFrom(targetKg, [
    goals.planStartWeightKg,
    earliestOf(weights)?.weightKg ?? null,
  ]);
  return referenceKg === null || referenceKg === targetKg
    ? null
    : { referenceKg, targetKg };
}

export function weightReading(
  weights: readonly LoggedWeight[],
  goals: Goals,
  weekEnd: CalendarDate,
): TraitReading {
  const ends = weightJourneyEnds(weights, goals);
  if (ends === null) {
    return NO_TARGET;
  }
  const window = windowOfWeeks(weekEnd, WEIGHT_WINDOW_WEEKS);
  const week = weights.filter((weight) => isInside(weight.date, window));
  if (week.length === 0) {
    return NO_DATA;
  }
  const meanKg =
    week.reduce((total, weight) => total + weight.weightKg, 0) / week.length;
  const journeyKg = Math.abs(ends.referenceKg - ends.targetKg);
  const direction = ends.referenceKg > ends.targetKg ? 1 : -1;
  return measured(
    (ends.referenceKg - meanKg) * direction,
    journeyKg * WEIGHT_MIDDLE_FROM_SHARE,
    journeyKg * WEIGHT_LEAN_FROM_SHARE,
  );
}
