import { IssueCollector, type Validated } from "../validation/issue.js";
import { type Exercise, displayExerciseName } from "./exercise.js";
import { type SetAmounts, validateSetAmounts } from "./set-amounts.js";

export const ROUTINE_NAME_MIN_LENGTH = 1;
export const ROUTINE_NAME_MAX_LENGTH = 60;
export const ROUTINE_EXERCISES_MIN = 1;
export const ROUTINE_EXERCISES_MAX = 20;
export const PLANNED_SETS_MIN = 1;
export const PLANNED_SETS_MAX = 20;
export const REST_SECONDS_MIN = 5;
export const REST_SECONDS_MAX = 600;
export const REST_SECONDS_DEFAULT = 60;

export interface PlannedExercise extends SetAmounts {
  readonly exerciseId: number;
  readonly sets: number;
}

export interface RoutineDetails {
  readonly name: string;
  readonly restSeconds: number;
  readonly exercises: readonly PlannedExercise[];
}

export interface Routine extends RoutineDetails {
  readonly id: number;
}

export interface RoutineDraft {
  readonly name: string;
  readonly restSeconds: number;
  readonly exercises: readonly PlannedExercise[];
}

const NO_AMOUNTS: SetAmounts = { reps: null, seconds: null, weightKg: null };

function isWholeBetween(
  value: number,
  minimum: number,
  maximum: number,
): boolean {
  return Number.isInteger(value) && value >= minimum && value <= maximum;
}

function validatePlannedExercise(
  planned: PlannedExercise,
  exercises: ReadonlyMap<number, Exercise>,
  collector: IssueCollector,
  path: readonly string[],
): PlannedExercise {
  if (!isWholeBetween(planned.sets, PLANNED_SETS_MIN, PLANNED_SETS_MAX)) {
    collector.add(
      [...path, "sets"],
      `must be a whole number between ${String(PLANNED_SETS_MIN)} and ${String(PLANNED_SETS_MAX)}`,
    );
  }
  const exercise = exercises.get(planned.exerciseId);
  if (exercise === undefined) {
    collector.add([...path, "exerciseId"], "must be a known exercise");
    return planned;
  }
  const amounts = collector.take(
    validateSetAmounts(exercise, planned, path),
    NO_AMOUNTS,
  );
  return { exerciseId: planned.exerciseId, sets: planned.sets, ...amounts };
}

export function createRoutineDetails(
  draft: RoutineDraft,
  exercises: ReadonlyMap<number, Exercise>,
): Validated<RoutineDetails> {
  const collector = new IssueCollector();
  const name = displayExerciseName(draft.name);
  if (
    name.length < ROUTINE_NAME_MIN_LENGTH ||
    name.length > ROUTINE_NAME_MAX_LENGTH
  ) {
    collector.add(
      ["name"],
      `must be between ${String(ROUTINE_NAME_MIN_LENGTH)} and ${String(ROUTINE_NAME_MAX_LENGTH)} characters`,
    );
  }
  if (!isWholeBetween(draft.restSeconds, REST_SECONDS_MIN, REST_SECONDS_MAX)) {
    collector.add(
      ["restSeconds"],
      `must be a whole number between ${String(REST_SECONDS_MIN)} and ${String(REST_SECONDS_MAX)}`,
    );
  }
  if (
    draft.exercises.length < ROUTINE_EXERCISES_MIN ||
    draft.exercises.length > ROUTINE_EXERCISES_MAX
  ) {
    collector.add(
      ["exercises"],
      `must hold between ${String(ROUTINE_EXERCISES_MIN)} and ${String(ROUTINE_EXERCISES_MAX)} exercises`,
    );
  }
  const seen = new Set<number>();
  const planned = draft.exercises.map((exercise, index) => {
    const path = ["exercises", String(index)];
    if (seen.has(exercise.exerciseId)) {
      collector.add(
        [...path, "exerciseId"],
        "an exercise appears once in a routine",
      );
    }
    seen.add(exercise.exerciseId);
    return validatePlannedExercise(exercise, exercises, collector, path);
  });
  return collector.result(() => ({
    name,
    restSeconds: draft.restSeconds,
    exercises: planned,
  }));
}

export function reorderedRoutineIds(
  currentIds: readonly number[],
  requestedIds: readonly number[],
): Validated<readonly number[]> {
  const collector = new IssueCollector();
  const current = new Set(currentIds);
  const requested = new Set(requestedIds);
  if (
    requested.size !== requestedIds.length ||
    requested.size !== current.size ||
    requestedIds.some((id) => !current.has(id))
  ) {
    collector.add(["routineIds"], "must name every routine exactly once");
  }
  return collector.result(() => requestedIds);
}
