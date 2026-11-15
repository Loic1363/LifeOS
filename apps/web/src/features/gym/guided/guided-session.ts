import type {
  GymExercise,
  GymRoutineSession,
  GymSetAmounts,
  GymWorkoutInput,
} from "@lifeos/contracts";
import { brusselsWallTime } from "../../../data";

export const REST_EXTENSION_SECONDS = 15;

const MILLISECONDS_PER_SECOND = 1000;
const SIDES = 2;

export interface GuidedExercise {
  readonly exercise: GymExercise;
  readonly sets: readonly GymSetAmounts[];
}

export interface StepPosition {
  readonly exerciseIndex: number;
  readonly setIndex: number;
}

export interface DoneSet extends GymSetAmounts {
  readonly exercise: GymExercise;
}

export type GuidedPhase =
  | ({ readonly kind: "set" } & StepPosition)
  | {
      readonly kind: "rest";
      readonly next: StepPosition;
      readonly endsAt: number;
    }
  | { readonly kind: "complete" }
  | { readonly kind: "summary" };

export interface GuidedSession {
  readonly routineId: number;
  readonly routineName: string;
  readonly restSeconds: number;
  readonly exercises: readonly GuidedExercise[];
  readonly startedAt: number;
  readonly finishedAt: number | null;
  readonly done: readonly DoneSet[];
  readonly phase: GuidedPhase;
}

export interface GuidedStep extends StepPosition {
  readonly exercise: GymExercise;
  readonly exerciseNumber: number;
  readonly exerciseCount: number;
  readonly setNumber: number;
  readonly setCount: number;
  readonly planned: GymSetAmounts;
}

export interface GuidedSummary {
  readonly exercises: number;
  readonly sets: number;
  readonly reps: number;
  readonly holdSeconds: number;
  readonly loadKg: number;
  readonly durationSeconds: number;
}

function firstStep(exercises: readonly GuidedExercise[]): GuidedPhase {
  return exercises.length === 0
    ? { kind: "complete" }
    : { kind: "set", exerciseIndex: 0, setIndex: 0 };
}

export function startSession(
  session: GymRoutineSession,
  now: number,
): GuidedSession {
  const exercises = session.exercises
    .filter(({ sets }) => sets.length > 0)
    .map(({ exercise, sets }) => ({ exercise, sets }));
  return {
    routineId: session.routineId,
    routineName: session.name,
    restSeconds: session.restSeconds,
    exercises,
    startedAt: now,
    finishedAt: null,
    done: [],
    phase: firstStep(exercises),
  };
}

function stepAfter(
  exercises: readonly GuidedExercise[],
  { exerciseIndex, setIndex }: StepPosition,
): StepPosition | null {
  const current = exercises[exerciseIndex];
  if (current !== undefined && setIndex + 1 < current.sets.length) {
    return { exerciseIndex, setIndex: setIndex + 1 };
  }
  return exerciseIndex + 1 < exercises.length
    ? { exerciseIndex: exerciseIndex + 1, setIndex: 0 }
    : null;
}

function lastWeightOf(
  done: readonly DoneSet[],
  exercise: GymExercise,
): number | null {
  return (
    done.findLast((set) => set.exercise.id === exercise.id)?.weightKg ?? null
  );
}

function stepAt(
  session: GuidedSession,
  position: StepPosition,
): GuidedStep | null {
  const guided = session.exercises[position.exerciseIndex];
  const planned = guided?.sets[position.setIndex];
  if (guided === undefined || planned === undefined) {
    return null;
  }
  const lastWeight = lastWeightOf(session.done, guided.exercise);
  return {
    ...position,
    exercise: guided.exercise,
    exerciseNumber: position.exerciseIndex + 1,
    exerciseCount: session.exercises.length,
    setNumber: position.setIndex + 1,
    setCount: guided.sets.length,
    planned:
      planned.weightKg === null || lastWeight === null
        ? planned
        : { ...planned, weightKg: lastWeight },
  };
}

export function currentStep(session: GuidedSession): GuidedStep | null {
  return session.phase.kind === "set" ? stepAt(session, session.phase) : null;
}

export function nextStep(session: GuidedSession): GuidedStep | null {
  return session.phase.kind === "rest"
    ? stepAt(session, session.phase.next)
    : null;
}

export function completeSet(
  session: GuidedSession,
  amounts: GymSetAmounts,
  now: number,
): GuidedSession {
  const step = currentStep(session);
  if (step === null) {
    return session;
  }
  const next = stepAfter(session.exercises, step);
  return {
    ...session,
    done: [...session.done, { exercise: step.exercise, ...amounts }],
    phase:
      next === null
        ? { kind: "complete" }
        : {
            kind: "rest",
            next,
            endsAt: now + session.restSeconds * MILLISECONDS_PER_SECOND,
          },
  };
}

export function remainingRestSeconds(
  session: GuidedSession,
  now: number,
): number {
  return session.phase.kind === "rest"
    ? Math.max(
        0,
        Math.ceil((session.phase.endsAt - now) / MILLISECONDS_PER_SECOND),
      )
    : 0;
}

export function extendRest(session: GuidedSession): GuidedSession {
  return session.phase.kind === "rest"
    ? {
        ...session,
        phase: {
          ...session.phase,
          endsAt:
            session.phase.endsAt +
            REST_EXTENSION_SECONDS * MILLISECONDS_PER_SECOND,
        },
      }
    : session;
}

export function skipRest(session: GuidedSession): GuidedSession {
  return session.phase.kind === "rest"
    ? { ...session, phase: { kind: "set", ...session.phase.next } }
    : session;
}

export function restElapsed(
  session: GuidedSession,
  now: number,
): GuidedSession {
  return session.phase.kind === "rest" && now >= session.phase.endsAt
    ? skipRest(session)
    : session;
}

export function finishSession(
  session: GuidedSession,
  now: number,
): GuidedSession {
  return { ...session, finishedAt: now, phase: { kind: "summary" } };
}

export function durationSecondsOf(session: GuidedSession, now: number): number {
  return Math.max(
    1,
    Math.round(
      ((session.finishedAt ?? now) - session.startedAt) /
        MILLISECONDS_PER_SECOND,
    ),
  );
}

function repetitionsOf(set: DoneSet): number {
  const reps = set.reps ?? 0;
  return set.exercise.measure === "reps_per_side" ? reps * SIDES : reps;
}

export function summaryOf(session: GuidedSession, now: number): GuidedSummary {
  return {
    exercises: new Set(session.done.map((set) => set.exercise.id)).size,
    sets: session.done.length,
    reps: session.done.reduce((sum, set) => sum + repetitionsOf(set), 0),
    holdSeconds: session.done.reduce((sum, set) => sum + (set.seconds ?? 0), 0),
    loadKg: session.done.reduce(
      (sum, set) =>
        sum +
        (set.exercise.load === "weighted"
          ? repetitionsOf(set) * (set.weightKg ?? 0)
          : 0),
      0,
    ),
    durationSeconds: durationSecondsOf(session, now),
  };
}

function startTimeOf(session: GuidedSession): string {
  const { hour, minute } = brusselsWallTime(new Date(session.startedAt));
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function workoutOf(
  session: GuidedSession,
  now: number,
): GymWorkoutInput | null {
  return session.done.length === 0
    ? null
    : {
        routineId: session.routineId,
        start: startTimeOf(session),
        durationSeconds: durationSecondsOf(session, now),
        notes: null,
        sets: session.done.map(({ exercise, reps, seconds, weightKg }) => ({
          exerciseId: exercise.id,
          reps,
          seconds,
          weightKg,
        })),
      };
}
