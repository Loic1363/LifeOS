import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { minuteOfLogDay } from "../calendar/log-day-time.js";
import { parseMinuteOfDay } from "../calendar/time-of-day.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import type { Exercise } from "./exercise.js";
import { type SetAmounts, validateSetAmounts } from "./set-amounts.js";

export const WORKOUT_SETS_MIN = 1;
export const WORKOUT_SETS_MAX = 200;
export const WORKOUT_NOTES_MAX_LENGTH = 500;
export const DURATION_SECONDS_MIN = 1;
export const DURATION_SECONDS_MAX = 86400;

export interface WorkoutSet extends SetAmounts {
  readonly exerciseId: number;
}

export interface WorkoutDetails {
  readonly day: CalendarDate;
  readonly routineId: number | null;
  readonly startMinute: number | null;
  readonly durationSeconds: number | null;
  readonly notes: string | null;
  readonly sets: readonly WorkoutSet[];
}

export interface Workout extends WorkoutDetails {
  readonly id: number;
}

export interface WorkoutDraft {
  readonly routineId: number | null;
  readonly start: string | null;
  readonly durationSeconds: number | null;
  readonly notes: string | null;
  readonly sets: readonly WorkoutSet[];
}

const NO_AMOUNTS: SetAmounts = { reps: null, seconds: null, weightKg: null };
const LAST = Number.MAX_SAFE_INTEGER;

function validateSet(
  set: WorkoutSet,
  exercises: ReadonlyMap<number, Exercise>,
  collector: IssueCollector,
  path: readonly string[],
): WorkoutSet {
  const exercise = exercises.get(set.exerciseId);
  if (exercise === undefined) {
    collector.add([...path, "exerciseId"], "must be a known exercise");
    return set;
  }
  const amounts = collector.take(
    validateSetAmounts(exercise, set, path),
    NO_AMOUNTS,
  );
  return { exerciseId: set.exerciseId, ...amounts };
}

function notesOf(
  text: string | null,
  collector: IssueCollector,
): string | null {
  const trimmed = text?.trim() ?? "";
  if (trimmed.length > WORKOUT_NOTES_MAX_LENGTH) {
    collector.add(
      ["notes"],
      `must be at most ${String(WORKOUT_NOTES_MAX_LENGTH)} characters`,
    );
  }
  return trimmed === "" ? null : trimmed;
}

export function createWorkoutDetails(
  day: CalendarDate,
  draft: WorkoutDraft,
  exercises: ReadonlyMap<number, Exercise>,
): Validated<WorkoutDetails> {
  const collector = new IssueCollector();
  const startMinute =
    draft.start === null
      ? null
      : collector.take(parseMinuteOfDay(draft.start, ["start"]), null);
  const { durationSeconds } = draft;
  if (
    durationSeconds !== null &&
    (!Number.isInteger(durationSeconds) ||
      durationSeconds < DURATION_SECONDS_MIN ||
      durationSeconds > DURATION_SECONDS_MAX)
  ) {
    collector.add(
      ["durationSeconds"],
      `must be a whole number between ${String(DURATION_SECONDS_MIN)} and ${String(DURATION_SECONDS_MAX)}`,
    );
  }
  if (
    draft.sets.length < WORKOUT_SETS_MIN ||
    draft.sets.length > WORKOUT_SETS_MAX
  ) {
    collector.add(
      ["sets"],
      `must hold between ${String(WORKOUT_SETS_MIN)} and ${String(WORKOUT_SETS_MAX)} sets`,
    );
  }
  const notes = notesOf(draft.notes, collector);
  const sets = draft.sets.map((set, index) =>
    validateSet(set, exercises, collector, ["sets", String(index)]),
  );
  return collector.result(() => ({
    day,
    routineId: draft.routineId,
    startMinute,
    durationSeconds,
    notes,
    sets,
  }));
}

function startOfLogDay(workout: Workout): number | null {
  return workout.startMinute === null
    ? null
    : minuteOfLogDay(workout.startMinute);
}

export function compareWorkouts(left: Workout, right: Workout): number {
  return (
    compareCalendarDates(left.day, right.day) ||
    (startOfLogDay(left) ?? LAST) - (startOfLogDay(right) ?? LAST) ||
    left.id - right.id
  );
}

export function oldestFirst(workouts: readonly Workout[]): readonly Workout[] {
  return [...workouts].sort(compareWorkouts);
}

export function latestFirst(workouts: readonly Workout[]): readonly Workout[] {
  return [...workouts].sort((left, right) => compareWorkouts(right, left));
}

function isDoneAfter(candidate: Workout, other: Workout): boolean {
  const days = compareCalendarDates(candidate.day, other.day);
  if (days !== 0) {
    return days > 0;
  }
  const candidateStart = startOfLogDay(candidate);
  const otherStart = startOfLogDay(other);
  if (
    candidateStart !== null &&
    otherStart !== null &&
    candidateStart !== otherStart
  ) {
    return candidateStart > otherStart;
  }
  return candidate.id > other.id;
}

export function lastWorkout(workouts: readonly Workout[]): Workout | null {
  return workouts.reduce<Workout | null>(
    (last, workout) =>
      last === null || isDoneAfter(workout, last) ? workout : last,
    null,
  );
}

export function exerciseIdsOf(sets: readonly WorkoutSet[]): readonly number[] {
  return [...new Set(sets.map((set) => set.exerciseId))];
}
