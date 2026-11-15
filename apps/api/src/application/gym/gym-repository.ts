import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { Exercise, ExerciseDetails } from "../../domain/gym/exercise.js";
import type { DaySets } from "../../domain/gym/gym-session.js";
import type { Routine, RoutineDetails } from "../../domain/gym/routine.js";
import type { Workout, WorkoutDetails } from "../../domain/gym/workout.js";

export interface StoredExercise extends Exercise {
  readonly inUse: boolean;
}

export interface StoredRoutine extends Routine {
  readonly lastWorkoutDay: CalendarDate | null;
}

export interface GymRepository {
  listExercises(): Promise<readonly StoredExercise[]>;
  addExercise(details: ExerciseDetails): Promise<StoredExercise>;
  updateExercise(
    id: number,
    details: ExerciseDetails,
  ): Promise<StoredExercise | null>;
  removeExercise(id: number): Promise<boolean>;

  listRoutines(): Promise<readonly StoredRoutine[]>;
  findRoutine(id: number): Promise<StoredRoutine | null>;
  addRoutine(details: RoutineDetails): Promise<StoredRoutine>;
  updateRoutine(
    id: number,
    details: RoutineDetails,
  ): Promise<StoredRoutine | null>;
  removeRoutine(id: number): Promise<boolean>;
  orderRoutines(routineIds: readonly number[]): Promise<void>;

  findWorkout(id: number): Promise<Workout | null>;
  findWorkoutsBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Workout[]>;
  findWorkoutsUntil(date: CalendarDate): Promise<readonly Workout[]>;
  findLastWorkoutOfRoutine(routineId: number): Promise<Workout | null>;
  addWorkout(details: WorkoutDetails): Promise<Workout>;
  updateWorkout(id: number, details: WorkoutDetails): Promise<Workout | null>;
  removeWorkout(id: number): Promise<boolean>;
  countSetsPerDay(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly DaySets[]>;

  holdsRecords(): Promise<boolean>;
  removeAll(): Promise<void>;
}

export const GYM_REPOSITORY = Symbol("GymRepository");
