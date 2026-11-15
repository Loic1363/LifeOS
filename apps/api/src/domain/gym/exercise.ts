import { IssueCollector, type Validated } from "../validation/issue.js";

export const GYM_MEASURES = ["reps", "reps_per_side", "seconds"] as const;

export type GymMeasure = (typeof GYM_MEASURES)[number];

export const GYM_LOADS = ["bodyweight", "weighted"] as const;

export type GymLoad = (typeof GYM_LOADS)[number];

export const EXERCISE_NAME_MIN_LENGTH = 1;
export const EXERCISE_NAME_MAX_LENGTH = 60;
export const SIDES = 2;

export interface ExerciseDetails {
  readonly name: string;
  readonly measure: GymMeasure;
  readonly load: GymLoad;
}

export interface Exercise extends ExerciseDetails {
  readonly id: number;
  readonly builtInKey: string | null;
  readonly figure: string | null;
}

export interface BuiltInExercise extends ExerciseDetails {
  readonly key: string;
  readonly figure: string;
}

export interface ExerciseDraft {
  readonly name: string;
  readonly measure: string;
  readonly load: string;
}

export const BUILT_IN_EXERCISES: readonly BuiltInExercise[] = [
  {
    key: "pushUp",
    name: "Push-up",
    measure: "reps",
    load: "bodyweight",
    figure: "pushUp",
  },
  {
    key: "elevatedPushUp",
    name: "Elevated push-up",
    measure: "reps",
    load: "bodyweight",
    figure: "elevatedPushUp",
  },
  {
    key: "bodyweightSquat",
    name: "Bodyweight squat",
    measure: "reps",
    load: "bodyweight",
    figure: "squat",
  },
  {
    key: "dumbbellBicepsCurl",
    name: "Dumbbell biceps curl",
    measure: "reps_per_side",
    load: "weighted",
    figure: "curl",
  },
  {
    key: "plank",
    name: "Plank",
    measure: "seconds",
    load: "bodyweight",
    figure: "plank",
  },
  {
    key: "crunch",
    name: "Crunch",
    measure: "reps",
    load: "bodyweight",
    figure: "crunch",
  },
];

const WHITESPACE_RUN = /\s+/g;
const COMBINING_MARKS = /\p{M}/gu;

export function isGymMeasure(value: string): value is GymMeasure {
  return GYM_MEASURES.some((measure) => measure === value);
}

export function isGymLoad(value: string): value is GymLoad {
  return GYM_LOADS.some((load) => load === value);
}

export function isBuiltIn(exercise: Exercise): boolean {
  return exercise.builtInKey !== null;
}

export function displayExerciseName(text: string): string {
  return text.replace(WHITESPACE_RUN, " ").trim();
}

export function normalizeExerciseName(text: string): string {
  return displayExerciseName(text)
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase();
}

export function createExerciseDetails(
  draft: ExerciseDraft,
): Validated<ExerciseDetails> {
  const collector = new IssueCollector();
  const name = displayExerciseName(draft.name);
  if (
    name.length < EXERCISE_NAME_MIN_LENGTH ||
    name.length > EXERCISE_NAME_MAX_LENGTH
  ) {
    collector.add(
      ["name"],
      `must be between ${String(EXERCISE_NAME_MIN_LENGTH)} and ${String(EXERCISE_NAME_MAX_LENGTH)} characters`,
    );
  }
  const { measure, load } = draft;
  if (!isGymMeasure(measure)) {
    collector.add(["measure"], "must be reps, reps_per_side or seconds");
  }
  if (!isGymLoad(load)) {
    collector.add(["load"], "must be bodyweight or weighted");
  }
  return collector.result(() => ({
    name,
    measure: isGymMeasure(measure) ? measure : "reps",
    load: isGymLoad(load) ? load : "bodyweight",
  }));
}

export function keepsItsKind(
  current: ExerciseDetails,
  next: ExerciseDetails,
): boolean {
  return current.measure === next.measure && current.load === next.load;
}

export function exercisesById(
  exercises: readonly Exercise[],
): ReadonlyMap<number, Exercise> {
  return new Map(exercises.map((exercise) => [exercise.id, exercise]));
}
