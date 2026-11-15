import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { IsoWeek } from "../../domain/calendar/iso-week.js";
import type {
  DatedSet,
  VolumeUnit,
  WeekVolume,
} from "../../domain/gym/exercise-progress.js";
import type { GymDaySummary } from "../../domain/gym/gym-session.js";
import type { SessionExercise } from "../../domain/gym/routine-session.js";
import type { Workout } from "../../domain/gym/workout.js";
import type {
  GymRepository,
  StoredExercise,
  StoredRoutine,
} from "./gym-repository.js";

export type ExerciseCatalog = ReadonlyMap<number, StoredExercise>;

export interface RoutineView {
  readonly routine: StoredRoutine;
  readonly catalog: ExerciseCatalog;
}

export interface RoutineListView {
  readonly routines: readonly StoredRoutine[];
  readonly catalog: ExerciseCatalog;
}

export interface RoutineSessionView {
  readonly routine: StoredRoutine;
  readonly exercises: readonly SessionExercise[];
  readonly catalog: ExerciseCatalog;
}

export interface WorkoutView {
  readonly workout: Workout;
  readonly routineName: string | null;
}

export interface WorkoutListView {
  readonly workouts: readonly WorkoutView[];
  readonly catalog: ExerciseCatalog;
}

export interface SingleWorkoutView extends WorkoutView {
  readonly catalog: ExerciseCatalog;
}

export interface GymDayView extends WorkoutListView {
  readonly date: CalendarDate;
  readonly summary: GymDaySummary;
}

export interface GymWeekView {
  readonly week: IsoWeek;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly sessions: number;
  readonly target: number;
}

export interface ExerciseProgressView {
  readonly exercise: StoredExercise;
  readonly lastDay: CalendarDate;
  readonly bestSet: DatedSet;
  readonly volumeUnit: VolumeUnit;
  readonly weeks: readonly WeekVolume[];
}

export interface GymOverviewView {
  readonly date: CalendarDate;
  readonly week: GymWeekView;
  readonly recentWorkouts: readonly WorkoutView[];
  readonly exercises: readonly ExerciseProgressView[];
  readonly catalog: ExerciseCatalog;
}

export async function loadCatalog(
  gym: GymRepository,
): Promise<ExerciseCatalog> {
  const exercises = await gym.listExercises();
  return new Map(exercises.map((exercise) => [exercise.id, exercise]));
}

export function routineNamesOf(
  routines: readonly StoredRoutine[],
): ReadonlyMap<number, string> {
  return new Map(routines.map((routine) => [routine.id, routine.name]));
}

export function workoutViews(
  workouts: readonly Workout[],
  routineNames: ReadonlyMap<number, string>,
): readonly WorkoutView[] {
  return workouts.map((workout) => ({
    workout,
    routineName:
      workout.routineId === null
        ? null
        : (routineNames.get(workout.routineId) ?? null),
  }));
}
