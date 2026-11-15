import type { CalendarDate } from "../src/domain/calendar/calendar-date.js";
import {
  BUILT_IN_EXERCISES,
  type Exercise,
  exercisesById,
} from "../src/domain/gym/exercise.js";
import type { RoutineDetails } from "../src/domain/gym/routine.js";
import type { Workout, WorkoutSet } from "../src/domain/gym/workout.js";

export const BUILT_IN_ROWS: readonly Exercise[] = BUILT_IN_EXERCISES.map(
  ({ key, figure, ...details }, index) => ({
    id: index + 1,
    ...details,
    builtInKey: key,
    figure,
  }),
);

function builtIn(key: string): Exercise {
  const exercise = BUILT_IN_ROWS.find(
    (candidate) => candidate.builtInKey === key,
  );
  if (exercise === undefined) {
    throw new Error(`No built-in exercise has the key "${key}"`);
  }
  return exercise;
}

export const PUSH_UP = builtIn("pushUp");
export const ELEVATED_PUSH_UP = builtIn("elevatedPushUp");
export const SQUAT = builtIn("bodyweightSquat");
export const CURL = builtIn("dumbbellBicepsCurl");
export const PLANK = builtIn("plank");
export const CRUNCH = builtIn("crunch");

export const BENCH_PRESS: Exercise = {
  id: 20,
  name: "Bench press",
  measure: "reps",
  load: "weighted",
  builtInKey: null,
  figure: null,
};

export const KNOWN_EXERCISES = exercisesById([...BUILT_IN_ROWS, BENCH_PRESS]);

export function repsSet(
  exercise: Exercise,
  reps: number,
  weightKg: number | null = null,
): WorkoutSet {
  return { exerciseId: exercise.id, reps, seconds: null, weightKg };
}

export function holdSet(exercise: Exercise, seconds: number): WorkoutSet {
  return { exerciseId: exercise.id, reps: null, seconds, weightKg: null };
}

export function setsOf(count: number, set: WorkoutSet): readonly WorkoutSet[] {
  return Array.from({ length: count }, () => set);
}

export const TYPICAL_SETS: readonly WorkoutSet[] = [
  ...setsOf(3, repsSet(PUSH_UP, 8)),
  ...setsOf(3, repsSet(CRUNCH, 10)),
  ...setsOf(3, repsSet(CURL, 10, 10)),
];

export const HOME_ROUTINE: RoutineDetails = {
  name: "Home routine",
  restSeconds: 60,
  exercises: [
    { exerciseId: PUSH_UP.id, sets: 3, reps: 8, seconds: null, weightKg: null },
    { exerciseId: CRUNCH.id, sets: 3, reps: 10, seconds: null, weightKg: null },
    { exerciseId: CURL.id, sets: 3, reps: 10, seconds: null, weightKg: 10 },
  ],
};

let nextWorkoutId = 1;

export function testWorkout(
  day: CalendarDate,
  sets: readonly WorkoutSet[] = TYPICAL_SETS,
  overrides: Partial<Workout> = {},
): Workout {
  return {
    id: nextWorkoutId++,
    day,
    routineId: null,
    startMinute: null,
    durationSeconds: null,
    notes: null,
    sets,
    ...overrides,
  };
}
