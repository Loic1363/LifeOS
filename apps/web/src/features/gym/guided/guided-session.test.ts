import type { GymRoutineSession, GymSetAmounts } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { CRUNCH, CURL, PLANK, PUSH_UP } from "../../../../test/gym-fixtures";
import {
  REST_EXTENSION_SECONDS,
  completeSet,
  currentStep,
  durationSecondsOf,
  extendRest,
  finishSession,
  nextStep,
  remainingRestSeconds,
  restElapsed,
  skipRest,
  startSession,
  summaryOf,
  workoutOf,
  type GuidedSession,
} from "./guided-session";

const START = Date.parse("2026-11-15T17:30:00Z");
const SECOND = 1000;

const reps = (
  count: number,
  weightKg: number | null = null,
): GymSetAmounts => ({
  reps: count,
  seconds: null,
  weightKg,
});

const three = (set: GymSetAmounts): GymSetAmounts[] => [set, set, set];

const HOME: GymRoutineSession = {
  routineId: 7,
  name: "Home routine",
  restSeconds: 60,
  lastWorkoutDay: "2026-11-13",
  exercises: [
    { exercise: PUSH_UP, fromLastWorkout: true, sets: three(reps(8)) },
    { exercise: CRUNCH, fromLastWorkout: true, sets: three(reps(10)) },
    { exercise: CURL, fromLastWorkout: true, sets: three(reps(10, 10)) },
  ],
};

function doneAsPlanned(session: GuidedSession, now: number): GuidedSession {
  const step = currentStep(session);
  if (step === null) {
    throw new Error("No set is waiting");
  }
  return completeSet(session, step.planned, now);
}

function throughEverySet(session: GuidedSession): GuidedSession {
  let current = session;
  let now = START;
  while (current.phase.kind !== "complete") {
    now += 30 * SECOND;
    current =
      current.phase.kind === "rest"
        ? skipRest(current)
        : doneAsPlanned(current, now);
  }
  return current;
}

describe("a guided session", () => {
  it("starts on the first set of the first exercise", () => {
    const session = startSession(HOME, START);

    expect(session.phase).toEqual({
      kind: "set",
      exerciseIndex: 0,
      setIndex: 0,
    });
    expect(currentStep(session)).toMatchObject({
      exercise: PUSH_UP,
      exerciseNumber: 1,
      exerciseCount: 3,
      setNumber: 1,
      setCount: 3,
      planned: reps(8),
    });
    expect(session.done).toEqual([]);
  });

  it("leaves out an exercise without any set, and is complete when nothing is planned", () => {
    const session = startSession(
      {
        ...HOME,
        exercises: [
          { exercise: PLANK, fromLastWorkout: false, sets: [] },
          ...HOME.exercises,
        ],
      },
      START,
    );

    expect(currentStep(session)?.exercise).toBe(PUSH_UP);
    expect(startSession({ ...HOME, exercises: [] }, START).phase).toEqual({
      kind: "complete",
    });
  });

  it("rests after a set, for the rest time of the routine", () => {
    const rested = doneAsPlanned(
      startSession(HOME, START),
      START + 20 * SECOND,
    );

    expect(rested.phase).toEqual({
      kind: "rest",
      next: { exerciseIndex: 0, setIndex: 1 },
      endsAt: START + 80 * SECOND,
    });
    expect(rested.done).toEqual([{ exercise: PUSH_UP, ...reps(8) }]);
    expect(nextStep(rested)).toMatchObject({ exercise: PUSH_UP, setNumber: 2 });
    expect(currentStep(rested)).toBeNull();
  });

  it("counts the rest down from its end instant, whatever happened in between", () => {
    const rested = doneAsPlanned(startSession(HOME, START), START);

    expect(remainingRestSeconds(rested, START)).toBe(60);
    expect(remainingRestSeconds(rested, START + 500)).toBe(60);
    expect(remainingRestSeconds(rested, START + 1500)).toBe(59);
    expect(remainingRestSeconds(rested, START + 47 * SECOND)).toBe(13);
    expect(remainingRestSeconds(rested, START + 60 * SECOND)).toBe(0);
    expect(remainingRestSeconds(rested, START + 600 * SECOND)).toBe(0);
    expect(remainingRestSeconds(startSession(HOME, START), START)).toBe(0);
  });

  it("brings the next set up at the end of the rest, not before", () => {
    const rested = doneAsPlanned(startSession(HOME, START), START);

    expect(restElapsed(rested, START + 59 * SECOND)).toBe(rested);
    expect(restElapsed(rested, START + 60 * SECOND).phase).toEqual({
      kind: "set",
      exerciseIndex: 0,
      setIndex: 1,
    });
  });

  it("adds fifteen seconds to the rest, as often as asked", () => {
    const rested = doneAsPlanned(startSession(HOME, START), START);
    const longer = extendRest(extendRest(rested));

    expect(REST_EXTENSION_SECONDS).toBe(15);
    expect(remainingRestSeconds(longer, START)).toBe(90);
    expect(extendRest(startSession(HOME, START))).toEqual(
      startSession(HOME, START),
    );
  });

  it("skips the rest", () => {
    const rested = doneAsPlanned(startSession(HOME, START), START);

    expect(currentStep(skipRest(rested))).toMatchObject({
      exercise: PUSH_UP,
      setNumber: 2,
    });
  });

  it("moves to the next exercise after the last set of an exercise", () => {
    let session = startSession(HOME, START);
    for (let set = 0; set < 3; set++) {
      session = skipRest(doneAsPlanned(session, START));
    }

    expect(currentStep(session)).toMatchObject({
      exercise: CRUNCH,
      exerciseNumber: 2,
      setNumber: 1,
    });
  });

  it("is complete after the last set, without a rest", () => {
    const session = throughEverySet(startSession(HOME, START));

    expect(session.phase).toEqual({ kind: "complete" });
    expect(session.done).toHaveLength(9);
    expect(currentStep(session)).toBeNull();
    expect(nextStep(session)).toBeNull();
  });

  it("records the amounts actually done, and keeps a changed weight for the next sets of that exercise", () => {
    let session = startSession(
      {
        ...HOME,
        exercises: [
          { exercise: CURL, fromLastWorkout: true, sets: three(reps(10, 10)) },
        ],
      },
      START,
    );
    session = skipRest(completeSet(session, reps(9, 12), START));

    expect(session.done).toEqual([{ exercise: CURL, ...reps(9, 12) }]);
    expect(currentStep(session)?.planned).toEqual(reps(10, 12));
  });

  it("ignores a set that is validated while resting", () => {
    const rested = doneAsPlanned(startSession(HOME, START), START);

    expect(completeSet(rested, reps(8), START)).toBe(rested);
  });
});

describe("the end of a guided session", () => {
  it("sums up the typical session: 3 exercises, 9 sets, 114 repetitions, 600 kg", () => {
    const session = finishSession(
      throughEverySet(startSession(HOME, START)),
      START + 21 * 60 * SECOND,
    );

    expect(session.phase).toEqual({ kind: "summary" });
    expect(summaryOf(session, START + 99 * 60 * SECOND)).toEqual({
      exercises: 3,
      sets: 9,
      reps: 114,
      holdSeconds: 0,
      loadKg: 600,
      durationSeconds: 1260,
    });
  });

  it("counts both dumbbells of the curl and the seconds of a hold", () => {
    let session = startSession(
      {
        ...HOME,
        exercises: [
          { exercise: CURL, fromLastWorkout: false, sets: [reps(10, 12)] },
          {
            exercise: PLANK,
            fromLastWorkout: false,
            sets: [{ reps: null, seconds: 40, weightKg: null }],
          },
        ],
      },
      START,
    );
    session = throughEverySet(session);

    expect(summaryOf(session, START + 5 * 60 * SECOND)).toMatchObject({
      exercises: 2,
      sets: 2,
      reps: 20,
      holdSeconds: 40,
      loadKg: 240,
    });
  });

  it("saves the sets actually done, with the routine, the start time in Brussels and the duration", () => {
    let session = startSession(HOME, START);
    session = skipRest(doneAsPlanned(session, START + 30 * SECOND));
    session = doneAsPlanned(session, START + 90 * SECOND);

    expect(workoutOf(session, START + 5 * 60 * SECOND)).toEqual({
      routineId: 7,
      start: "18:30",
      durationSeconds: 300,
      notes: null,
      sets: [
        { exerciseId: PUSH_UP.id, ...reps(8) },
        { exerciseId: PUSH_UP.id, ...reps(8) },
      ],
    });
  });

  it("has nothing to save before the first set is done", () => {
    expect(workoutOf(startSession(HOME, START), START + SECOND)).toBeNull();
  });

  it("lasts at least a second, and stops counting once finished", () => {
    const session = startSession(HOME, START);

    expect(durationSecondsOf(session, START)).toBe(1);
    expect(
      durationSecondsOf(
        finishSession(session, START + 90 * SECOND),
        START + 1e7,
      ),
    ).toBe(90);
  });
});
