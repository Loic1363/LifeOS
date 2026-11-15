import {
  GYM_BUILT_IN_EXERCISES,
  GYM_DURATION_SECONDS_MAX,
  GYM_DURATION_SECONDS_MIN,
  GYM_EXERCISE_NAME_MAX_LENGTH,
  GYM_EXERCISE_NAME_MIN_LENGTH,
  GYM_FIGURES,
  GYM_LOADS as CONTRACT_GYM_LOADS,
  GYM_MEASURES as CONTRACT_GYM_MEASURES,
  GYM_PLANNED_SETS_MAX,
  GYM_PLANNED_SETS_MIN,
  GYM_RECENT_WORKOUTS,
  GYM_REPS_MAX,
  GYM_REPS_MIN,
  GYM_REST_SECONDS_DEFAULT,
  GYM_REST_SECONDS_MAX,
  GYM_REST_SECONDS_MIN,
  GYM_ROUTINE_EXERCISES_MAX,
  GYM_ROUTINE_EXERCISES_MIN,
  GYM_ROUTINE_NAME_MAX_LENGTH,
  GYM_ROUTINE_NAME_MIN_LENGTH,
  GYM_SECONDS_MAX,
  GYM_SECONDS_MIN,
  GYM_SESSION_MIN_SETS as CONTRACT_GYM_SESSION_MIN_SETS,
  GYM_VOLUME_UNITS,
  GYM_VOLUME_WEEKS,
  GYM_WEIGHT_KG_MAX,
  GYM_WEIGHT_KG_MIN,
  GYM_WEIGHT_KG_STEP,
  GYM_WORKOUT_NOTES_MAX_LENGTH,
  GYM_WORKOUT_SETS_MAX,
  GYM_WORKOUT_SETS_MIN,
  WEEKLY_GYM_SESSIONS_DEFAULT as CONTRACT_WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_GYM_SESSIONS_MAX as CONTRACT_WEEKLY_GYM_SESSIONS_MAX,
  WEEKLY_GYM_SESSIONS_MIN as CONTRACT_WEEKLY_GYM_SESSIONS_MIN,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  RECENT_WORKOUTS,
  VOLUME_WEEKS,
} from "../application/gym/get-gym-overview.js";
import {
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_GYM_SESSIONS_MAX,
  WEEKLY_GYM_SESSIONS_MIN,
} from "../domain/goals/goals.js";
import {
  BUILT_IN_EXERCISES,
  EXERCISE_NAME_MAX_LENGTH,
  EXERCISE_NAME_MIN_LENGTH,
  GYM_LOADS,
  GYM_MEASURES,
} from "../domain/gym/exercise.js";
import { VOLUME_UNITS } from "../domain/gym/exercise-progress.js";
import { GYM_SESSION_MIN_SETS } from "../domain/gym/gym-session.js";
import {
  PLANNED_SETS_MAX,
  PLANNED_SETS_MIN,
  REST_SECONDS_DEFAULT,
  REST_SECONDS_MAX,
  REST_SECONDS_MIN,
  ROUTINE_EXERCISES_MAX,
  ROUTINE_EXERCISES_MIN,
  ROUTINE_NAME_MAX_LENGTH,
  ROUTINE_NAME_MIN_LENGTH,
} from "../domain/gym/routine.js";
import {
  HOLD_SECONDS_MAX,
  HOLD_SECONDS_MIN,
  REPS_MAX,
  REPS_MIN,
  WEIGHT_KG_MAX,
  WEIGHT_KG_MIN,
  WEIGHT_KG_STEP,
} from "../domain/gym/set-amounts.js";
import {
  DURATION_SECONDS_MAX,
  DURATION_SECONDS_MIN,
  WORKOUT_NOTES_MAX_LENGTH,
  WORKOUT_SETS_MAX,
  WORKOUT_SETS_MIN,
} from "../domain/gym/workout.js";

describe("the gym of the contracts and of the domain", () => {
  it("name the same measures, loads and volume units in the same order", () => {
    expect(CONTRACT_GYM_MEASURES).toEqual(GYM_MEASURES);
    expect(CONTRACT_GYM_LOADS).toEqual(GYM_LOADS);
    expect(GYM_VOLUME_UNITS).toEqual(VOLUME_UNITS);
  });

  it("know the same built-in exercises and figures", () => {
    expect(GYM_BUILT_IN_EXERCISES).toEqual(
      BUILT_IN_EXERCISES.map((exercise) => exercise.key),
    );
    expect(GYM_FIGURES).toEqual(
      BUILT_IN_EXERCISES.map((exercise) => exercise.figure),
    );
  });

  it("make a session of the same number of sets", () => {
    expect(CONTRACT_GYM_SESSION_MIN_SETS).toBe(GYM_SESSION_MIN_SETS);
  });

  it("agree on the names and sizes of exercises and routines", () => {
    expect(GYM_EXERCISE_NAME_MIN_LENGTH).toBe(EXERCISE_NAME_MIN_LENGTH);
    expect(GYM_EXERCISE_NAME_MAX_LENGTH).toBe(EXERCISE_NAME_MAX_LENGTH);
    expect(GYM_ROUTINE_NAME_MIN_LENGTH).toBe(ROUTINE_NAME_MIN_LENGTH);
    expect(GYM_ROUTINE_NAME_MAX_LENGTH).toBe(ROUTINE_NAME_MAX_LENGTH);
    expect(GYM_ROUTINE_EXERCISES_MIN).toBe(ROUTINE_EXERCISES_MIN);
    expect(GYM_ROUTINE_EXERCISES_MAX).toBe(ROUTINE_EXERCISES_MAX);
    expect(GYM_PLANNED_SETS_MIN).toBe(PLANNED_SETS_MIN);
    expect(GYM_PLANNED_SETS_MAX).toBe(PLANNED_SETS_MAX);
  });

  it("agree on repetitions, seconds, weights and rest", () => {
    expect(GYM_REPS_MIN).toBe(REPS_MIN);
    expect(GYM_REPS_MAX).toBe(REPS_MAX);
    expect(GYM_SECONDS_MIN).toBe(HOLD_SECONDS_MIN);
    expect(GYM_SECONDS_MAX).toBe(HOLD_SECONDS_MAX);
    expect(GYM_WEIGHT_KG_MIN).toBe(WEIGHT_KG_MIN);
    expect(GYM_WEIGHT_KG_MAX).toBe(WEIGHT_KG_MAX);
    expect(GYM_WEIGHT_KG_STEP).toBe(WEIGHT_KG_STEP);
    expect(GYM_REST_SECONDS_MIN).toBe(REST_SECONDS_MIN);
    expect(GYM_REST_SECONDS_MAX).toBe(REST_SECONDS_MAX);
    expect(GYM_REST_SECONDS_DEFAULT).toBe(REST_SECONDS_DEFAULT);
  });

  it("agree on the workout limits and on the overview", () => {
    expect(GYM_WORKOUT_SETS_MIN).toBe(WORKOUT_SETS_MIN);
    expect(GYM_WORKOUT_SETS_MAX).toBe(WORKOUT_SETS_MAX);
    expect(GYM_WORKOUT_NOTES_MAX_LENGTH).toBe(WORKOUT_NOTES_MAX_LENGTH);
    expect(GYM_DURATION_SECONDS_MIN).toBe(DURATION_SECONDS_MIN);
    expect(GYM_DURATION_SECONDS_MAX).toBe(DURATION_SECONDS_MAX);
    expect(GYM_RECENT_WORKOUTS).toBe(RECENT_WORKOUTS);
    expect(GYM_VOLUME_WEEKS).toBe(VOLUME_WEEKS);
  });

  it("agree on the weekly target of gym sessions", () => {
    expect(CONTRACT_WEEKLY_GYM_SESSIONS_MIN).toBe(WEEKLY_GYM_SESSIONS_MIN);
    expect(CONTRACT_WEEKLY_GYM_SESSIONS_MAX).toBe(WEEKLY_GYM_SESSIONS_MAX);
    expect(CONTRACT_WEEKLY_GYM_SESSIONS_DEFAULT).toBe(
      WEEKLY_GYM_SESSIONS_DEFAULT,
    );
  });
});
