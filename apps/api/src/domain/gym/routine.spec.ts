import { describe, expect, it } from "vitest";
import {
  CRUNCH,
  CURL,
  HOME_ROUTINE,
  KNOWN_EXERCISES,
  PLANK,
  PUSH_UP,
} from "../../../test/gym-records.js";
import type { Validated } from "../validation/issue.js";
import {
  type RoutineDetails,
  type RoutineDraft,
  createRoutineDetails,
  reorderedRoutineIds,
} from "./routine.js";
import { routineSession } from "./routine-session.js";
import type { WorkoutDetails } from "./workout.js";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";

function issuePaths(result: Validated<RoutineDetails>): string[] {
  return result.ok ? [] : result.issues.map((issue) => issue.path.join("."));
}

const planned = (
  exerciseId: number,
  sets: number,
  reps: number | null,
  seconds: number | null = null,
  weightKg: number | null = null,
): RoutineDraft["exercises"][number] => ({
  exerciseId,
  sets,
  reps,
  seconds,
  weightKg,
});

describe("createRoutineDetails", () => {
  it("keeps the typical home routine as planned, in its order", () => {
    expect(createRoutineDetails(HOME_ROUTINE, KNOWN_EXERCISES)).toEqual({
      ok: true,
      value: HOME_ROUTINE,
    });
  });

  it("tidies the name and keeps a plank planned in seconds", () => {
    const result = createRoutineDetails(
      {
        name: "  Core  ",
        restSeconds: 45,
        exercises: [planned(PLANK.id, 3, null, 40)],
      },
      KNOWN_EXERCISES,
    );

    expect(result).toEqual({
      ok: true,
      value: {
        name: "Core",
        restSeconds: 45,
        exercises: [planned(PLANK.id, 3, null, 40)],
      },
    });
  });

  it("refuses a blank name, a rest outside 5 to 600 seconds and an empty list", () => {
    expect(
      issuePaths(
        createRoutineDetails(
          { name: " ", restSeconds: 4, exercises: [] },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual(["name", "restSeconds", "exercises"]);
    expect(
      issuePaths(
        createRoutineDetails(
          { ...HOME_ROUTINE, restSeconds: 601 },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual(["restSeconds"]);
  });

  it("refuses an unknown exercise and planned sets outside 1 to 20", () => {
    expect(
      issuePaths(
        createRoutineDetails(
          {
            ...HOME_ROUTINE,
            exercises: [planned(999, 3, 8), planned(PUSH_UP.id, 0, 8)],
          },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual(["exercises.0.exerciseId", "exercises.1.sets"]);
  });

  it("checks the planned amounts against each exercise", () => {
    expect(
      issuePaths(
        createRoutineDetails(
          {
            ...HOME_ROUTINE,
            exercises: [
              planned(CURL.id, 3, 10),
              planned(PLANK.id, 3, 12),
              planned(PUSH_UP.id, 3, 8, null, 5),
            ],
          },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual([
      "exercises.0.weightKg",
      "exercises.1.seconds",
      "exercises.1.reps",
      "exercises.2.weightKg",
    ]);
  });

  it("holds an exercise once", () => {
    expect(
      issuePaths(
        createRoutineDetails(
          {
            ...HOME_ROUTINE,
            exercises: [planned(PUSH_UP.id, 3, 8), planned(PUSH_UP.id, 2, 6)],
          },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual(["exercises.1.exerciseId"]);
  });

  it("holds at most twenty exercises", () => {
    const many = Array.from({ length: 21 }, () => planned(PUSH_UP.id, 3, 8));

    expect(
      issuePaths(
        createRoutineDetails(
          { ...HOME_ROUTINE, exercises: many },
          KNOWN_EXERCISES,
        ),
      ),
    ).toContain("exercises");
  });
});

describe("reorderedRoutineIds", () => {
  it("accepts the same routines in another order", () => {
    expect(reorderedRoutineIds([1, 2, 3], [3, 1, 2])).toEqual({
      ok: true,
      value: [3, 1, 2],
    });
  });

  it("refuses a missing, an unknown or a repeated routine", () => {
    for (const requested of [
      [1, 2],
      [1, 2, 4],
      [1, 1, 2],
      [1, 2, 3, 3],
    ]) {
      expect(reorderedRoutineIds([1, 2, 3], requested).ok).toBe(false);
    }
  });
});

describe("routineSession", () => {
  const day = unsafeCalendarDate(2026, 11, 13);
  const lastWorkout: WorkoutDetails = {
    day,
    routineId: 1,
    startMinute: null,
    durationSeconds: null,
    notes: null,
    sets: [
      { exerciseId: PUSH_UP.id, reps: 9, seconds: null, weightKg: null },
      { exerciseId: CURL.id, reps: 10, seconds: null, weightKg: 12 },
      { exerciseId: PUSH_UP.id, reps: 7, seconds: null, weightKg: null },
      { exerciseId: CURL.id, reps: 8, seconds: null, weightKg: 12 },
    ],
  };

  it("starts from the plan when the routine was never done", () => {
    expect(routineSession(HOME_ROUTINE, null)).toEqual([
      {
        exerciseId: PUSH_UP.id,
        fromLastWorkout: false,
        sets: Array.from({ length: 3 }, () => ({
          reps: 8,
          seconds: null,
          weightKg: null,
        })),
      },
      {
        exerciseId: CRUNCH.id,
        fromLastWorkout: false,
        sets: Array.from({ length: 3 }, () => ({
          reps: 10,
          seconds: null,
          weightKg: null,
        })),
      },
      {
        exerciseId: CURL.id,
        fromLastWorkout: false,
        sets: Array.from({ length: 3 }, () => ({
          reps: 10,
          seconds: null,
          weightKg: 10,
        })),
      },
    ]);
  });

  it("starts from the sets of the last workout, in the order of the routine", () => {
    const session = routineSession(HOME_ROUTINE, lastWorkout);

    expect(session.map((exercise) => exercise.exerciseId)).toEqual([
      PUSH_UP.id,
      CRUNCH.id,
      CURL.id,
    ]);
    expect(session[0]).toEqual({
      exerciseId: PUSH_UP.id,
      fromLastWorkout: true,
      sets: [
        { reps: 9, seconds: null, weightKg: null },
        { reps: 7, seconds: null, weightKg: null },
      ],
    });
    expect(session[2]?.sets).toEqual([
      { reps: 10, seconds: null, weightKg: 12 },
      { reps: 8, seconds: null, weightKg: 12 },
    ]);
  });

  it("falls back to the plan for an exercise skipped last time", () => {
    const crunches = routineSession(HOME_ROUTINE, lastWorkout)[1];

    expect(crunches?.fromLastWorkout).toBe(false);
    expect(crunches?.sets).toHaveLength(3);
  });
});
