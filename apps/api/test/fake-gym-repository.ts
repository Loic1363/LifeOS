import type {
  GymRepository,
  StoredExercise,
  StoredRoutine,
} from "../src/application/gym/gym-repository.js";
import {
  type CalendarDate,
  compareCalendarDates,
} from "../src/domain/calendar/calendar-date.js";
import {
  BUILT_IN_EXERCISES,
  type Exercise,
  type ExerciseDetails,
  isBuiltIn,
  normalizeExerciseName,
} from "../src/domain/gym/exercise.js";
import { type DaySets, setsPerDay } from "../src/domain/gym/gym-session.js";
import type { Routine, RoutineDetails } from "../src/domain/gym/routine.js";
import {
  type Workout,
  type WorkoutDetails,
  compareWorkouts,
  lastWorkout,
} from "../src/domain/gym/workout.js";

function within(date: CalendarDate, from: CalendarDate, to: CalendarDate) {
  return (
    compareCalendarDates(date, from) >= 0 && compareCalendarDates(date, to) <= 0
  );
}

export class FakeGymRepository implements GymRepository {
  private exercises: Exercise[] = BUILT_IN_EXERCISES.map(
    ({ key, figure, ...details }, index) => ({
      id: index + 1,
      ...details,
      builtInKey: key,
      figure,
    }),
  );
  private routines: Routine[] = [];
  private workouts: Workout[] = [];
  private nextExerciseId = BUILT_IN_EXERCISES.length + 1;
  private nextRoutineId = 1;
  private nextWorkoutId = 1;

  builtIn(key: string): StoredExercise {
    const exercise = this.exercises.find(
      (candidate) => candidate.builtInKey === key,
    );
    if (exercise === undefined) {
      throw new Error(`No built-in exercise has the key "${key}"`);
    }
    return this.stored(exercise);
  }

  allWorkouts(): readonly Workout[] {
    return this.workouts;
  }

  private isUsed(id: number): boolean {
    return (
      this.routines.some((routine) =>
        routine.exercises.some((planned) => planned.exerciseId === id),
      ) ||
      this.workouts.some((workout) =>
        workout.sets.some((set) => set.exerciseId === id),
      )
    );
  }

  private stored(exercise: Exercise): StoredExercise {
    return { ...exercise, inUse: this.isUsed(exercise.id) };
  }

  private storedRoutine(routine: Routine): StoredRoutine {
    const last = lastWorkout(
      this.workouts.filter((workout) => workout.routineId === routine.id),
    );
    return { ...routine, lastWorkoutDay: last?.day ?? null };
  }

  listExercises(): Promise<readonly StoredExercise[]> {
    return Promise.resolve(
      this.exercises.map((exercise) => this.stored(exercise)),
    );
  }

  addExercise(details: ExerciseDetails): Promise<StoredExercise> {
    const name = normalizeExerciseName(details.name);
    if (
      this.exercises.some(
        (exercise) => normalizeExerciseName(exercise.name) === name,
      )
    ) {
      return Promise.reject(new Error("The exercise name is already taken"));
    }
    const exercise: Exercise = {
      id: this.nextExerciseId++,
      ...details,
      builtInKey: null,
      figure: null,
    };
    this.exercises.push(exercise);
    return Promise.resolve(this.stored(exercise));
  }

  updateExercise(
    id: number,
    details: ExerciseDetails,
  ): Promise<StoredExercise | null> {
    const current = this.exercises.find((exercise) => exercise.id === id);
    if (current === undefined || isBuiltIn(current)) {
      return Promise.resolve(null);
    }
    const updated: Exercise = { ...current, ...details };
    this.exercises = this.exercises.map((exercise) =>
      exercise.id === id ? updated : exercise,
    );
    return Promise.resolve(this.stored(updated));
  }

  removeExercise(id: number): Promise<boolean> {
    const current = this.exercises.find((exercise) => exercise.id === id);
    if (current === undefined || isBuiltIn(current) || this.isUsed(id)) {
      return Promise.resolve(false);
    }
    this.exercises = this.exercises.filter((exercise) => exercise.id !== id);
    return Promise.resolve(true);
  }

  listRoutines(): Promise<readonly StoredRoutine[]> {
    return Promise.resolve(
      this.routines.map((routine) => this.storedRoutine(routine)),
    );
  }

  findRoutine(id: number): Promise<StoredRoutine | null> {
    const routine = this.routines.find((candidate) => candidate.id === id);
    return Promise.resolve(
      routine === undefined ? null : this.storedRoutine(routine),
    );
  }

  addRoutine(details: RoutineDetails): Promise<StoredRoutine> {
    const routine: Routine = { id: this.nextRoutineId++, ...details };
    this.routines.push(routine);
    return Promise.resolve(this.storedRoutine(routine));
  }

  updateRoutine(
    id: number,
    details: RoutineDetails,
  ): Promise<StoredRoutine | null> {
    if (!this.routines.some((routine) => routine.id === id)) {
      return Promise.resolve(null);
    }
    const updated: Routine = { id, ...details };
    this.routines = this.routines.map((routine) =>
      routine.id === id ? updated : routine,
    );
    return Promise.resolve(this.storedRoutine(updated));
  }

  removeRoutine(id: number): Promise<boolean> {
    const before = this.routines.length;
    this.routines = this.routines.filter((routine) => routine.id !== id);
    this.workouts = this.workouts.map((workout) =>
      workout.routineId === id ? { ...workout, routineId: null } : workout,
    );
    return Promise.resolve(this.routines.length < before);
  }

  orderRoutines(routineIds: readonly number[]): Promise<void> {
    this.routines = [...this.routines].sort(
      (left, right) =>
        routineIds.indexOf(left.id) - routineIds.indexOf(right.id),
    );
    return Promise.resolve();
  }

  findWorkout(id: number): Promise<Workout | null> {
    return Promise.resolve(
      this.workouts.find((workout) => workout.id === id) ?? null,
    );
  }

  findWorkoutsBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Workout[]> {
    return Promise.resolve(
      this.workouts
        .filter((workout) => within(workout.day, from, to))
        .sort(compareWorkouts),
    );
  }

  findWorkoutsUntil(date: CalendarDate): Promise<readonly Workout[]> {
    return Promise.resolve(
      this.workouts
        .filter((workout) => compareCalendarDates(workout.day, date) <= 0)
        .sort(compareWorkouts),
    );
  }

  findLastWorkoutOfRoutine(routineId: number): Promise<Workout | null> {
    return Promise.resolve(
      lastWorkout(
        this.workouts.filter((workout) => workout.routineId === routineId),
      ),
    );
  }

  addWorkout(details: WorkoutDetails): Promise<Workout> {
    const workout: Workout = { id: this.nextWorkoutId++, ...details };
    this.workouts.push(workout);
    return Promise.resolve(workout);
  }

  updateWorkout(id: number, details: WorkoutDetails): Promise<Workout | null> {
    if (!this.workouts.some((workout) => workout.id === id)) {
      return Promise.resolve(null);
    }
    const updated: Workout = { id, ...details };
    this.workouts = this.workouts.map((workout) =>
      workout.id === id ? updated : workout,
    );
    return Promise.resolve(updated);
  }

  removeWorkout(id: number): Promise<boolean> {
    const before = this.workouts.length;
    this.workouts = this.workouts.filter((workout) => workout.id !== id);
    return Promise.resolve(this.workouts.length < before);
  }

  countSetsPerDay(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly DaySets[]> {
    return Promise.resolve(
      setsPerDay(
        this.workouts.filter((workout) => within(workout.day, from, to)),
      ),
    );
  }

  holdsRecords(): Promise<boolean> {
    return Promise.resolve(
      this.workouts.length > 0 ||
        this.routines.length > 0 ||
        this.exercises.some((exercise) => !isBuiltIn(exercise)),
    );
  }

  removeAll(): Promise<void> {
    this.workouts = [];
    this.routines = [];
    this.exercises = this.exercises.filter(isBuiltIn);
    return Promise.resolve();
  }
}
