import {
  type NumberBounds,
  validateBoundedNumber,
} from "../validation/bounded-number.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import { hasAtMostDecimals } from "../validation/number-step.js";
import { type ExerciseDetails, SIDES } from "./exercise.js";

export const REPS_MIN = 1;
export const REPS_MAX = 999;
export const HOLD_SECONDS_MIN = 1;
export const HOLD_SECONDS_MAX = 3600;
export const WEIGHT_KG_MIN = 0.25;
export const WEIGHT_KG_MAX = 500;
export const WEIGHT_KG_STEP = 0.25;

export const REPS_BOUNDS: NumberBounds = {
  name: "reps",
  minimum: REPS_MIN,
  maximum: REPS_MAX,
  decimals: 0,
};

export const HOLD_SECONDS_BOUNDS: NumberBounds = {
  name: "seconds",
  minimum: HOLD_SECONDS_MIN,
  maximum: HOLD_SECONDS_MAX,
  decimals: 0,
};

export interface SetAmounts {
  readonly reps: number | null;
  readonly seconds: number | null;
  readonly weightKg: number | null;
}

const WEIGHT_MESSAGE = `weightKg must be a multiple of ${String(WEIGHT_KG_STEP)} between ${String(WEIGHT_KG_MIN)} and ${String(WEIGHT_KG_MAX)}`;

function isWeight(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= WEIGHT_KG_MIN &&
    value <= WEIGHT_KG_MAX &&
    hasAtMostDecimals(value / WEIGHT_KG_STEP, 0)
  );
}

function requiredAmount(
  collector: IssueCollector,
  value: number | null,
  bounds: NumberBounds,
  path: readonly string[],
  reason: string,
): number | null {
  if (value === null) {
    collector.add(path, reason);
    return null;
  }
  return collector.take(validateBoundedNumber(value, bounds, path), null);
}

export function validateSetAmounts(
  exercise: ExerciseDetails,
  amounts: SetAmounts,
  path: readonly string[] = [],
): Validated<SetAmounts> {
  const collector = new IssueCollector();
  const held = exercise.measure === "seconds";
  const reps = held
    ? null
    : requiredAmount(
        collector,
        amounts.reps,
        REPS_BOUNDS,
        [...path, "reps"],
        "is required for an exercise counted in repetitions",
      );
  const seconds = held
    ? requiredAmount(
        collector,
        amounts.seconds,
        HOLD_SECONDS_BOUNDS,
        [...path, "seconds"],
        "is required for an exercise measured in seconds",
      )
    : null;
  if (held && amounts.reps !== null) {
    collector.add(
      [...path, "reps"],
      "must be empty for an exercise measured in seconds",
    );
  }
  if (!held && amounts.seconds !== null) {
    collector.add(
      [...path, "seconds"],
      "must be empty for an exercise counted in repetitions",
    );
  }
  const weightPath = [...path, "weightKg"];
  if (exercise.load === "bodyweight" && amounts.weightKg !== null) {
    collector.add(weightPath, "must be empty for a bodyweight exercise");
  }
  if (exercise.load === "weighted") {
    if (amounts.weightKg === null) {
      collector.add(weightPath, "is required for a weighted exercise");
    } else if (!isWeight(amounts.weightKg)) {
      collector.add(weightPath, WEIGHT_MESSAGE);
    }
  }
  return collector.result(() => ({
    reps,
    seconds,
    weightKg: exercise.load === "weighted" ? amounts.weightKg : null,
  }));
}

export function repetitionsOf(
  exercise: ExerciseDetails,
  amounts: SetAmounts,
): number {
  const reps = amounts.reps ?? 0;
  return exercise.measure === "reps_per_side" ? reps * SIDES : reps;
}

export function holdSecondsOf(
  exercise: ExerciseDetails,
  amounts: SetAmounts,
): number {
  return exercise.measure === "seconds" ? (amounts.seconds ?? 0) : 0;
}

export function loadKgOf(
  exercise: ExerciseDetails,
  amounts: SetAmounts,
): number {
  return exercise.load === "weighted"
    ? repetitionsOf(exercise, amounts) * (amounts.weightKg ?? 0)
    : 0;
}

export function sameAmounts(left: SetAmounts, right: SetAmounts): boolean {
  return (
    left.reps === right.reps &&
    left.seconds === right.seconds &&
    left.weightKg === right.weightKg
  );
}
