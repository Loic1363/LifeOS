import type { Exercise } from "./exercise.js";
import { holdSecondsOf, loadKgOf, repetitionsOf } from "./set-amounts.js";
import { type WorkoutSet, exerciseIdsOf } from "./workout.js";

export interface WorkoutTotals {
  readonly exercises: number;
  readonly sets: number;
  readonly reps: number;
  readonly holdSeconds: number;
  readonly loadKg: number;
}

export function workoutTotals(
  sets: readonly WorkoutSet[],
  exercises: ReadonlyMap<number, Exercise>,
): WorkoutTotals {
  let reps = 0;
  let holdSeconds = 0;
  let loadKg = 0;
  for (const set of sets) {
    const exercise = exercises.get(set.exerciseId);
    if (exercise !== undefined) {
      reps += repetitionsOf(exercise, set);
      holdSeconds += holdSecondsOf(exercise, set);
      loadKg += loadKgOf(exercise, set);
    }
  }
  return {
    exercises: exerciseIdsOf(sets).length,
    sets: sets.length,
    reps,
    holdSeconds,
    loadKg,
  };
}
