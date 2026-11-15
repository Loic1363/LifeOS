import {
  GYM_PLANNED_SETS_MAX,
  GYM_PLANNED_SETS_MIN,
  GYM_REST_SECONDS_DEFAULT,
  GYM_REST_SECONDS_MAX,
  GYM_REST_SECONDS_MIN,
  GYM_ROUTINE_EXERCISES_MAX,
  GYM_ROUTINE_NAME_MAX_LENGTH,
  type GymExercise,
  type GymRoutine,
  type GymRoutineInput,
} from "@lifeos/contracts";
import { amountsOf } from "./workout-draft";

export interface PlannedDraft {
  readonly key: string;
  readonly exercise: GymExercise;
  readonly sets: string;
  readonly amount: string;
  readonly weight: string;
}

export interface RoutineDraft {
  readonly name: string;
  readonly restSeconds: string;
  readonly exercises: readonly PlannedDraft[];
}

export type SentRoutine =
  | { readonly ok: true; readonly input: GymRoutineInput }
  | { readonly ok: false; readonly reason: string };

export const NAME_NEEDED = "Name the routine";
export const EXERCISE_NEEDED = "Add an exercise to the routine";
export const PLAN_INCOMPLETE =
  "Fill in the sets, the amount and the weight of every exercise";
export const REST_HINT = `The rest goes from ${String(GYM_REST_SECONDS_MIN)} to ${String(GYM_REST_SECONDS_MAX)} seconds`;

const DEFAULT_SETS = "3";
const DIGITS = /^\d{0,3}$/;

let lastKey = 0;

function newKey(): string {
  lastKey += 1;
  return `planned-${String(lastKey)}`;
}

export const EMPTY_ROUTINE_DRAFT: RoutineDraft = {
  name: "",
  restSeconds: String(GYM_REST_SECONDS_DEFAULT),
  exercises: [],
};

export function isCountText(text: string): boolean {
  return DIGITS.test(text);
}

export function draftOfRoutine(routine: GymRoutine): RoutineDraft {
  return {
    name: routine.name,
    restSeconds: String(routine.restSeconds),
    exercises: routine.exercises.map((planned) => {
      const amount =
        planned.exercise.measure === "seconds" ? planned.seconds : planned.reps;
      return {
        key: newKey(),
        exercise: planned.exercise,
        sets: String(planned.sets),
        amount: amount === null ? "" : String(amount),
        weight: planned.weightKg === null ? "" : String(planned.weightKg),
      };
    }),
  };
}

export function canPlanMore(draft: RoutineDraft): boolean {
  return draft.exercises.length < GYM_ROUTINE_EXERCISES_MAX;
}

export function withPlanned(
  draft: RoutineDraft,
  exercise: GymExercise,
): RoutineDraft {
  return draft.exercises.some((planned) => planned.exercise.id === exercise.id)
    ? draft
    : {
        ...draft,
        exercises: [
          ...draft.exercises,
          {
            key: newKey(),
            exercise,
            sets: DEFAULT_SETS,
            amount: "",
            weight: "",
          },
        ],
      };
}

export function withoutPlanned(draft: RoutineDraft, key: string): RoutineDraft {
  return {
    ...draft,
    exercises: draft.exercises.filter((planned) => planned.key !== key),
  };
}

export function withPlannedEdited(
  draft: RoutineDraft,
  key: string,
  change: Partial<Pick<PlannedDraft, "sets" | "amount" | "weight">>,
): RoutineDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((planned) =>
      planned.key === key ? { ...planned, ...change } : planned,
    ),
  };
}

export function withPlannedMoved(
  draft: RoutineDraft,
  key: string,
  by: -1 | 1,
): RoutineDraft {
  const from = draft.exercises.findIndex((planned) => planned.key === key);
  const to = from + by;
  const moved = draft.exercises[from];
  const other = draft.exercises[to];
  if (moved === undefined || other === undefined) {
    return draft;
  }
  const exercises = [...draft.exercises];
  exercises[from] = other;
  exercises[to] = moved;
  return { ...draft, exercises };
}

function wholeBetween(text: string, minimum: number, maximum: number) {
  const value = Number(text);
  return text !== "" &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= maximum
    ? value
    : null;
}

export function sentRoutine(draft: RoutineDraft): SentRoutine {
  const name = draft.name.trim().slice(0, GYM_ROUTINE_NAME_MAX_LENGTH);
  if (name === "") {
    return { ok: false, reason: NAME_NEEDED };
  }
  const restSeconds = wholeBetween(
    draft.restSeconds,
    GYM_REST_SECONDS_MIN,
    GYM_REST_SECONDS_MAX,
  );
  if (restSeconds === null) {
    return { ok: false, reason: REST_HINT };
  }
  if (draft.exercises.length === 0) {
    return { ok: false, reason: EXERCISE_NEEDED };
  }
  const exercises = draft.exercises.flatMap((planned) => {
    const sets = wholeBetween(
      planned.sets,
      GYM_PLANNED_SETS_MIN,
      GYM_PLANNED_SETS_MAX,
    );
    const amounts = amountsOf(planned.exercise, planned);
    return sets === null || amounts === null
      ? []
      : [{ exerciseId: planned.exercise.id, sets, ...amounts }];
  });
  if (exercises.length < draft.exercises.length) {
    return { ok: false, reason: PLAN_INCOMPLETE };
  }
  return { ok: true, input: { name, restSeconds, exercises } };
}
