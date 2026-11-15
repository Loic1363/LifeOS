import {
  GYM_DURATION_SECONDS_MAX,
  GYM_REPS_MAX,
  GYM_REPS_MIN,
  GYM_SECONDS_MAX,
  GYM_SECONDS_MIN,
  GYM_WEIGHT_KG_MAX,
  GYM_WEIGHT_KG_MIN,
  GYM_WEIGHT_KG_STEP,
  GYM_WORKOUT_NOTES_MAX_LENGTH,
  GYM_WORKOUT_SETS_MAX,
  type CalendarDateText,
  type GymExercise,
  type GymRoutineSession,
  type GymSetAmounts,
  type GymWorkout,
  type GymWorkoutInput,
} from "@lifeos/contracts";
import { isWeighted } from "./gym-labels";

export interface SetDraft {
  readonly key: string;
  readonly amount: string;
  readonly weight: string;
}

export interface ExerciseBlock {
  readonly key: string;
  readonly exercise: GymExercise;
  readonly sets: readonly SetDraft[];
}

export interface WorkoutDraft {
  readonly routineId: number | null;
  readonly routineName: string | null;
  readonly start: string | null;
  readonly durationMinutes: string;
  readonly notes: string;
  readonly blocks: readonly ExerciseBlock[];
}

export type SentWorkout =
  | { readonly ok: true; readonly input: GymWorkoutInput }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly invalidSets: ReadonlySet<string>;
    };

export const NO_SET_YET = "Add an exercise to save the workout";
export const INCOMPLETE_SETS = "Fill in every set to save the workout";
export const WEIGHT_STEP_HINT = "Weights go by 0.25 kg, from 0.25 to 500";
export const DURATION_HINT = "The duration is a whole number of minutes";
export const TOO_MANY_SETS = `A workout holds at most ${String(GYM_WORKOUT_SETS_MAX)} sets`;

const SECONDS_PER_MINUTE = 60;
const AMOUNT_TEXT = /^\d{0,4}$/;
const WEIGHT_TEXT = /^\d{0,3}([.,]\d{0,2})?$/;
const MINUTES_TEXT = /^\d{0,4}$/;
const NO_INVALID_SETS: ReadonlySet<string> = new Set();
const STEP_TOLERANCE = 1e-6;

let lastKey = 0;

function newKey(prefix: string): string {
  lastKey += 1;
  return `${prefix}-${String(lastKey)}`;
}

export const EMPTY_WORKOUT_DRAFT: WorkoutDraft = {
  routineId: null,
  routineName: null,
  start: null,
  durationMinutes: "",
  notes: "",
  blocks: [],
};

export function isAmountText(text: string): boolean {
  return AMOUNT_TEXT.test(text);
}

export function isWeightText(text: string): boolean {
  return WEIGHT_TEXT.test(text);
}

export function isMinutesText(text: string): boolean {
  return MINUTES_TEXT.test(text);
}

function setDraftOf(exercise: GymExercise, amounts: GymSetAmounts): SetDraft {
  const amount =
    exercise.measure === "seconds" ? amounts.seconds : amounts.reps;
  return {
    key: newKey("set"),
    amount: amount === null ? "" : String(amount),
    weight: amounts.weightKg === null ? "" : String(amounts.weightKg),
  };
}

function emptySet(): SetDraft {
  return { key: newKey("set"), amount: "", weight: "" };
}

function blockOf(
  exercise: GymExercise,
  sets: readonly GymSetAmounts[],
): ExerciseBlock {
  return {
    key: newKey("block"),
    exercise,
    sets: sets.map((set) => setDraftOf(exercise, set)),
  };
}

export function draftOfWorkout(workout: GymWorkout): WorkoutDraft {
  const order: number[] = [];
  const byExercise = new Map<
    number,
    { exercise: GymExercise; sets: GymSetAmounts[] }
  >();
  for (const { exercise, ...amounts } of workout.sets) {
    const group = byExercise.get(exercise.id);
    if (group === undefined) {
      order.push(exercise.id);
      byExercise.set(exercise.id, { exercise, sets: [amounts] });
    } else {
      group.sets.push(amounts);
    }
  }
  return {
    routineId: workout.routineId,
    routineName: workout.routineName,
    start: workout.start,
    durationMinutes:
      workout.durationSeconds === null
        ? ""
        : String(
            Math.max(
              1,
              Math.round(workout.durationSeconds / SECONDS_PER_MINUTE),
            ),
          ),
    notes: workout.notes ?? "",
    blocks: order.flatMap((id) => {
      const group = byExercise.get(id);
      return group === undefined ? [] : [blockOf(group.exercise, group.sets)];
    }),
  };
}

export function draftOfSession(session: GymRoutineSession): WorkoutDraft {
  return {
    ...EMPTY_WORKOUT_DRAFT,
    routineId: session.routineId,
    routineName: session.name,
    blocks: session.exercises.map(({ exercise, sets }) =>
      blockOf(exercise, sets),
    ),
  };
}

export function holdsExercise(
  draft: WorkoutDraft,
  exerciseId: number,
): boolean {
  return draft.blocks.some((block) => block.exercise.id === exerciseId);
}

export function withExercise(
  draft: WorkoutDraft,
  exercise: GymExercise,
): WorkoutDraft {
  return holdsExercise(draft, exercise.id)
    ? draft
    : {
        ...draft,
        blocks: [
          ...draft.blocks,
          { key: newKey("block"), exercise, sets: [emptySet()] },
        ],
      };
}

function withBlock(
  draft: WorkoutDraft,
  blockKey: string,
  change: (block: ExerciseBlock) => ExerciseBlock | null,
): WorkoutDraft {
  return {
    ...draft,
    blocks: draft.blocks.flatMap((block) => {
      if (block.key !== blockKey) {
        return [block];
      }
      const changed = change(block);
      return changed === null ? [] : [changed];
    }),
  };
}

export function withRepeatedSet(
  draft: WorkoutDraft,
  blockKey: string,
): WorkoutDraft {
  return withBlock(draft, blockKey, (block) => {
    const previous = block.sets.at(-1);
    return {
      ...block,
      sets: [
        ...block.sets,
        previous === undefined
          ? emptySet()
          : { ...previous, key: newKey("set") },
      ],
    };
  });
}

export function withoutSet(
  draft: WorkoutDraft,
  blockKey: string,
  setKey: string,
): WorkoutDraft {
  return withBlock(draft, blockKey, (block) => {
    const sets = block.sets.filter((set) => set.key !== setKey);
    return sets.length === 0 ? null : { ...block, sets };
  });
}

export function withSetEdited(
  draft: WorkoutDraft,
  blockKey: string,
  setKey: string,
  change: Partial<Pick<SetDraft, "amount" | "weight">>,
): WorkoutDraft {
  return withBlock(draft, blockKey, (block) => ({
    ...block,
    sets: block.sets.map((set) =>
      set.key === setKey ? { ...set, ...change } : set,
    ),
  }));
}

export function setCountOf(draft: WorkoutDraft): number {
  return draft.blocks.reduce((total, block) => total + block.sets.length, 0);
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

export function weightOf(text: string): number | null {
  const value = Number(text.replace(",", "."));
  const steps = value / GYM_WEIGHT_KG_STEP;
  return text !== "" &&
    Number.isFinite(value) &&
    value >= GYM_WEIGHT_KG_MIN &&
    value <= GYM_WEIGHT_KG_MAX &&
    Math.abs(steps - Math.round(steps)) < STEP_TOLERANCE
    ? value
    : null;
}

export function amountsOf(
  exercise: GymExercise,
  set: Pick<SetDraft, "amount" | "weight">,
): GymSetAmounts | null {
  const held = exercise.measure === "seconds";
  const amount = held
    ? wholeBetween(set.amount, GYM_SECONDS_MIN, GYM_SECONDS_MAX)
    : wholeBetween(set.amount, GYM_REPS_MIN, GYM_REPS_MAX);
  const weightKg = isWeighted(exercise) ? weightOf(set.weight) : null;
  if (amount === null || (isWeighted(exercise) && weightKg === null)) {
    return null;
  }
  return {
    reps: held ? null : amount,
    seconds: held ? amount : null,
    weightKg,
  };
}

function isWeightOffStep(exercise: GymExercise, set: SetDraft): boolean {
  return (
    isWeighted(exercise) && set.weight !== "" && weightOf(set.weight) === null
  );
}

function durationSecondsOf(minutes: string): number | null | undefined {
  if (minutes === "") {
    return null;
  }
  const seconds = Number(minutes) * SECONDS_PER_MINUTE;
  return Number.isInteger(seconds) &&
    seconds >= SECONDS_PER_MINUTE &&
    seconds <= GYM_DURATION_SECONDS_MAX
    ? seconds
    : undefined;
}

export function sentWorkout(
  draft: WorkoutDraft,
  day: CalendarDateText,
): SentWorkout {
  const refused = (
    reason: string,
    invalidSets = NO_INVALID_SETS,
  ): SentWorkout => ({ ok: false, reason, invalidSets });
  if (setCountOf(draft) === 0) {
    return refused(NO_SET_YET);
  }
  if (setCountOf(draft) > GYM_WORKOUT_SETS_MAX) {
    return refused(TOO_MANY_SETS);
  }
  const invalidSets = new Set<string>();
  const sets = draft.blocks.flatMap((block) =>
    block.sets.flatMap((set) => {
      const amounts = amountsOf(block.exercise, set);
      if (amounts === null) {
        invalidSets.add(set.key);
        return [];
      }
      return [{ exerciseId: block.exercise.id, ...amounts }];
    }),
  );
  if (invalidSets.size > 0) {
    const offStep = draft.blocks.some((block) =>
      block.sets.some((set) => isWeightOffStep(block.exercise, set)),
    );
    return refused(offStep ? WEIGHT_STEP_HINT : INCOMPLETE_SETS, invalidSets);
  }
  const durationSeconds = durationSecondsOf(draft.durationMinutes);
  if (durationSeconds === undefined) {
    return refused(DURATION_HINT);
  }
  const notes = draft.notes.trim().slice(0, GYM_WORKOUT_NOTES_MAX_LENGTH);
  return {
    ok: true,
    input: {
      day,
      routineId: draft.routineId,
      start: draft.start,
      durationSeconds,
      notes: notes === "" ? null : notes,
      sets,
    },
  };
}
