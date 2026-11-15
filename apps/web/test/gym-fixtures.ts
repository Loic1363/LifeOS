import type {
  GymExercise,
  GymRoutine,
  GymSet,
  GymWorkout,
} from "@lifeos/contracts";

export const PUSH_UP: GymExercise = {
  id: 1,
  name: "Push-up",
  measure: "reps",
  load: "bodyweight",
  builtIn: "pushUp",
  figure: "pushUp",
  inUse: true,
};

export const ELEVATED_PUSH_UP: GymExercise = {
  id: 2,
  name: "Elevated push-up",
  measure: "reps",
  load: "bodyweight",
  builtIn: "elevatedPushUp",
  figure: "elevatedPushUp",
  inUse: false,
};

export const SQUAT: GymExercise = {
  id: 3,
  name: "Bodyweight squat",
  measure: "reps",
  load: "bodyweight",
  builtIn: "bodyweightSquat",
  figure: "squat",
  inUse: false,
};

export const CURL: GymExercise = {
  id: 4,
  name: "Dumbbell biceps curl",
  measure: "reps_per_side",
  load: "weighted",
  builtIn: "dumbbellBicepsCurl",
  figure: "curl",
  inUse: true,
};

export const PLANK: GymExercise = {
  id: 5,
  name: "Plank",
  measure: "seconds",
  load: "bodyweight",
  builtIn: "plank",
  figure: "plank",
  inUse: false,
};

export const CRUNCH: GymExercise = {
  id: 6,
  name: "Crunch",
  measure: "reps",
  load: "bodyweight",
  builtIn: "crunch",
  figure: "crunch",
  inUse: true,
};

export const BUILT_IN_EXERCISES: readonly GymExercise[] = [
  PUSH_UP,
  ELEVATED_PUSH_UP,
  SQUAT,
  CURL,
  PLANK,
  CRUNCH,
];

export function repsSet(
  exercise: GymExercise,
  reps: number,
  weightKg: number | null = null,
): GymSet {
  return { exercise, reps, seconds: null, weightKg };
}

export function holdSet(exercise: GymExercise, seconds: number): GymSet {
  return { exercise, reps: null, seconds, weightKg: null };
}

function three(set: GymSet): GymSet[] {
  return [set, set, set];
}

export const TYPICAL_SETS: readonly GymSet[] = [
  ...three(repsSet(PUSH_UP, 8)),
  ...three(repsSet(CRUNCH, 10)),
  ...three(repsSet(CURL, 10, 10)),
];

export function typicalWorkout(
  overrides: Partial<GymWorkout> = {},
): GymWorkout {
  return {
    id: 1,
    day: "2026-11-15",
    routineId: null,
    routineName: null,
    start: null,
    durationSeconds: null,
    notes: null,
    sets: [...TYPICAL_SETS],
    totals: { exercises: 3, sets: 9, reps: 114, holdSeconds: 0, loadKg: 600 },
    ...overrides,
  };
}

export const HOME_ROUTINE: GymRoutine = {
  id: 1,
  name: "Home routine",
  restSeconds: 60,
  lastWorkoutDay: null,
  exercises: [
    { exercise: PUSH_UP, sets: 3, reps: 8, seconds: null, weightKg: null },
    { exercise: CRUNCH, sets: 3, reps: 10, seconds: null, weightKg: null },
    { exercise: CURL, sets: 3, reps: 10, seconds: null, weightKg: 10 },
  ],
};
