import {
  type GymDayResponse,
  type GymExercise,
  type GymExercisesResponse,
  type GymOverviewResponse,
  type GymRoutine,
  type GymRoutineSession,
  type GymRoutinesResponse,
  type GymWorkout,
  gymDayResponseSchema,
  gymExerciseSchema,
  gymExercisesResponseSchema,
  gymOverviewResponseSchema,
  gymRoutineSchema,
  gymRoutineSessionSchema,
  gymRoutinesResponseSchema,
  gymWorkoutSchema,
} from "@lifeos/contracts";
import type {
  StoredExercise,
  StoredRoutine,
} from "../../application/gym/gym-repository.js";
import type {
  ExerciseCatalog,
  GymDayView,
  GymOverviewView,
  RoutineListView,
  RoutineSessionView,
  RoutineView,
  SingleWorkoutView,
  WorkoutView,
} from "../../application/gym/gym-views.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import { formatMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import type { SetAmounts } from "../../domain/gym/set-amounts.js";
import { workoutTotals } from "../../domain/gym/workout-totals.js";
import { quantityValue } from "../precision/response-precision.js";

function exerciseFields(exercise: StoredExercise): unknown {
  return {
    id: exercise.id,
    name: exercise.name,
    measure: exercise.measure,
    load: exercise.load,
    builtIn: exercise.builtInKey,
    figure: exercise.figure,
    inUse: exercise.inUse,
  };
}

function knownExercise(catalog: ExerciseCatalog, id: number): StoredExercise {
  const exercise = catalog.get(id);
  if (exercise === undefined) {
    throw new Error(`Exercise ${String(id)} is missing from the catalogue`);
  }
  return exercise;
}

function amountFields({ reps, seconds, weightKg }: SetAmounts): SetAmounts {
  return { reps, seconds, weightKg };
}

function optionalDay(day: CalendarDate | null): string | null {
  return day === null ? null : formatCalendarDate(day);
}

function routineFields(
  routine: StoredRoutine,
  catalog: ExerciseCatalog,
): unknown {
  return {
    id: routine.id,
    name: routine.name,
    restSeconds: routine.restSeconds,
    exercises: routine.exercises.map((planned) => ({
      exercise: exerciseFields(knownExercise(catalog, planned.exerciseId)),
      sets: planned.sets,
      ...amountFields(planned),
    })),
    lastWorkoutDay: optionalDay(routine.lastWorkoutDay),
  };
}

function workoutFields(
  { workout, routineName }: WorkoutView,
  catalog: ExerciseCatalog,
): unknown {
  const totals = workoutTotals(workout.sets, catalog);
  return {
    id: workout.id,
    day: formatCalendarDate(workout.day),
    routineId: workout.routineId,
    routineName,
    start:
      workout.startMinute === null
        ? null
        : formatMinuteOfDay(workout.startMinute),
    durationSeconds: workout.durationSeconds,
    notes: workout.notes,
    sets: workout.sets.map((set) => ({
      exercise: exerciseFields(knownExercise(catalog, set.exerciseId)),
      ...amountFields(set),
    })),
    totals: { ...totals, loadKg: quantityValue(totals.loadKg) },
  };
}

export function toExerciseResponse(exercise: StoredExercise): GymExercise {
  return gymExerciseSchema.parse(exerciseFields(exercise));
}

export function toExercisesResponse(
  exercises: readonly StoredExercise[],
): GymExercisesResponse {
  return gymExercisesResponseSchema.parse({
    exercises: exercises.map(exerciseFields),
  });
}

export function toRoutineResponse({
  routine,
  catalog,
}: RoutineView): GymRoutine {
  return gymRoutineSchema.parse(routineFields(routine, catalog));
}

export function toRoutinesResponse({
  routines,
  catalog,
}: RoutineListView): GymRoutinesResponse {
  return gymRoutinesResponseSchema.parse({
    routines: routines.map((routine) => routineFields(routine, catalog)),
  });
}

export function toRoutineSessionResponse({
  routine,
  exercises,
  catalog,
}: RoutineSessionView): GymRoutineSession {
  return gymRoutineSessionSchema.parse({
    routineId: routine.id,
    name: routine.name,
    restSeconds: routine.restSeconds,
    lastWorkoutDay: optionalDay(routine.lastWorkoutDay),
    exercises: exercises.map((exercise) => ({
      exercise: exerciseFields(knownExercise(catalog, exercise.exerciseId)),
      fromLastWorkout: exercise.fromLastWorkout,
      sets: exercise.sets.map(amountFields),
    })),
  });
}

export function toWorkoutResponse({
  catalog,
  ...view
}: SingleWorkoutView): GymWorkout {
  return gymWorkoutSchema.parse(workoutFields(view, catalog));
}

export function toGymDayResponse({
  date,
  workouts,
  summary,
  catalog,
}: GymDayView): GymDayResponse {
  return gymDayResponseSchema.parse({
    date: formatCalendarDate(date),
    workouts: workouts.map((view) => workoutFields(view, catalog)),
    summary,
  });
}

export function toGymOverviewResponse({
  date,
  week,
  recentWorkouts,
  exercises,
  catalog,
}: GymOverviewView): GymOverviewResponse {
  return gymOverviewResponseSchema.parse({
    date: formatCalendarDate(date),
    week: {
      isoWeek: formatIsoWeek(week.week),
      from: formatCalendarDate(week.from),
      to: formatCalendarDate(week.to),
      sessions: week.sessions,
      target: week.target,
    },
    recentWorkouts: recentWorkouts.map((view) => workoutFields(view, catalog)),
    exercises: exercises.map((progress) => ({
      exercise: exerciseFields(progress.exercise),
      lastDay: formatCalendarDate(progress.lastDay),
      bestSet: {
        day: formatCalendarDate(progress.bestSet.day),
        ...amountFields(progress.bestSet),
      },
      volumeUnit: progress.volumeUnit,
      weeks: progress.weeks.map((volume) => ({
        isoWeek: formatIsoWeek(volume.week),
        from: formatCalendarDate(volume.from),
        to: formatCalendarDate(volume.to),
        volume: quantityValue(volume.volume),
        sets: volume.sets,
      })),
    })),
  });
}
