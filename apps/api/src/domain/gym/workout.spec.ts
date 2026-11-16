import { describe, expect, it } from "vitest";
import {
  BENCH_PRESS,
  CRUNCH,
  CURL,
  KNOWN_EXERCISES,
  PLANK,
  PUSH_UP,
  TYPICAL_SETS,
  holdSet,
  repsSet,
  setsOf,
  testWorkout,
} from "../../../test/gym-records.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import type { Validated } from "../validation/issue.js";
import {
  GYM_SESSION_MIN_SETS,
  gymDaySummary,
  isGymSession,
  sessionDays,
  sessionsBetween,
  setsPerDay,
} from "./gym-session.js";
import {
  type WorkoutDetails,
  type WorkoutDraft,
  compareWorkouts,
  createWorkoutDetails,
  exerciseIdsOf,
  lastWorkout,
  latestFirst,
  oldestFirst,
} from "./workout.js";
import { workoutTotals } from "./workout-totals.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const MONDAY = unsafeCalendarDate(2026, 11, 9);

const DRAFT: WorkoutDraft = {
  routineId: null,
  start: null,
  durationSeconds: null,
  notes: null,
  sets: TYPICAL_SETS,
};

function issuePaths(result: Validated<WorkoutDetails>): string[] {
  return result.ok ? [] : result.issues.map((issue) => issue.path.join("."));
}

describe("createWorkoutDetails", () => {
  it("keeps the typical session on its day with its nine sets in order", () => {
    const result = createWorkoutDetails(SUNDAY, DRAFT, KNOWN_EXERCISES);

    expect(result).toEqual({
      ok: true,
      value: {
        day: SUNDAY,
        routineId: null,
        startMinute: null,
        durationSeconds: null,
        notes: null,
        sets: TYPICAL_SETS,
      },
    });
  });

  it("keeps a routine, a start time, a duration and trimmed notes", () => {
    const result = createWorkoutDetails(
      SUNDAY,
      {
        ...DRAFT,
        routineId: 3,
        start: "18:30",
        durationSeconds: 1260,
        notes: "  Felt strong  ",
      },
      KNOWN_EXERCISES,
    );

    expect(result.ok && result.value).toMatchObject({
      routineId: 3,
      startMinute: 18 * 60 + 30,
      durationSeconds: 1260,
      notes: "Felt strong",
    });
  });

  it("turns blank notes into none", () => {
    const result = createWorkoutDetails(
      SUNDAY,
      { ...DRAFT, notes: "   " },
      KNOWN_EXERCISES,
    );

    expect(result.ok && result.value.notes).toBeNull();
  });

  it("refuses a workout without sets, a bad time, a bad duration and overlong notes", () => {
    expect(
      issuePaths(
        createWorkoutDetails(
          SUNDAY,
          {
            routineId: null,
            start: "24:10",
            durationSeconds: 0,
            notes: "x".repeat(501),
            sets: [],
          },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual(["start", "durationSeconds", "sets", "notes"]);
  });

  it("checks each set against its exercise", () => {
    expect(
      issuePaths(
        createWorkoutDetails(
          SUNDAY,
          {
            ...DRAFT,
            sets: [
              repsSet(PUSH_UP, 8),
              repsSet(CURL, 10),
              { exerciseId: 999, reps: 5, seconds: null, weightKg: null },
              holdSet(PUSH_UP, 30),
            ],
          },
          KNOWN_EXERCISES,
        ),
      ),
    ).toEqual([
      "sets.1.weightKg",
      "sets.2.exerciseId",
      "sets.3.reps",
      "sets.3.seconds",
    ]);
  });
});

describe("the order of workouts", () => {
  it("is the day, then the start time with untimed ones last, then creation", () => {
    const evening = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 1110 });
    const morning = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 450 });
    const untimed = testWorkout(SUNDAY);
    const earlier = testWorkout(MONDAY);

    expect([evening, untimed, morning, earlier].sort(compareWorkouts)).toEqual([
      earlier,
      morning,
      evening,
      untimed,
    ]);
    expect(latestFirst([earlier, morning, untimed, evening])).toEqual([
      untimed,
      evening,
      morning,
      earlier,
    ]);
  });

  it("puts a start before five after the evening of its log day, and before the untimed ones", () => {
    const afterMidnight = testWorkout(SUNDAY, TYPICAL_SETS, {
      startMinute: 60,
    });
    const evening = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 1380 });
    const atFive = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 300 });
    const untimed = testWorkout(SUNDAY);

    expect(oldestFirst([untimed, afterMidnight, evening, atFive])).toEqual([
      atFive,
      evening,
      afterMidnight,
      untimed,
    ]);
    expect(latestFirst([atFive, afterMidnight, evening])).toEqual([
      afterMidnight,
      evening,
      atFive,
    ]);
  });
});

describe("the last workout", () => {
  it("is none without a workout", () => {
    expect(lastWorkout([])).toBeNull();
  });

  it("is the one of the latest day", () => {
    const earlier = testWorkout(MONDAY, TYPICAL_SETS, { startMinute: 1300 });
    const later = testWorkout(SUNDAY);

    expect(lastWorkout([later, earlier])).toBe(later);
  });

  it("is the one that started last when both of a day have a start time", () => {
    const evening = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 1110 });
    const morning = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 450 });

    expect(lastWorkout([evening, morning])).toBe(evening);
  });

  it("is the one started after midnight rather than the one of the evening before it", () => {
    const evening = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 1380 });
    const afterMidnight = testWorkout(SUNDAY, TYPICAL_SETS, {
      startMinute: 60,
    });

    expect(lastWorkout([afterMidnight, evening])).toBe(afterMidnight);
    expect(lastWorkout([evening, afterMidnight])).toBe(afterMidnight);
  });

  it("is the one recorded last when one of a day has no start time", () => {
    const untimed = testWorkout(SUNDAY);
    const timed = testWorkout(SUNDAY, TYPICAL_SETS, { startMinute: 450 });
    const untimedAgain = testWorkout(SUNDAY);

    expect(lastWorkout([untimed, timed])).toBe(timed);
    expect(lastWorkout([timed, untimedAgain, untimed])).toBe(untimedAgain);
  });
});

describe("workoutTotals", () => {
  it("adds up the typical session: 3 exercises, 9 sets, 114 repetitions, 600 kg", () => {
    expect(workoutTotals(TYPICAL_SETS, KNOWN_EXERCISES)).toEqual({
      exercises: 3,
      sets: 9,
      reps: 3 * 8 + 3 * 10 + 3 * 20,
      holdSeconds: 0,
      loadKg: 600,
    });
  });

  it("adds the seconds of holds apart from the repetitions", () => {
    expect(
      workoutTotals(
        [holdSet(PLANK, 40), holdSet(PLANK, 35), repsSet(CRUNCH, 12)],
        KNOWN_EXERCISES,
      ),
    ).toEqual({ exercises: 2, sets: 3, reps: 12, holdSeconds: 75, loadKg: 0 });
  });

  it("counts a barbell once per repetition", () => {
    expect(
      workoutTotals(setsOf(3, repsSet(BENCH_PRESS, 5, 60)), KNOWN_EXERCISES)
        .loadKg,
    ).toBe(900);
  });

  it("lists each exercise once, in the order it first appears", () => {
    expect(exerciseIdsOf(TYPICAL_SETS)).toEqual([
      PUSH_UP.id,
      CRUNCH.id,
      CURL.id,
    ]);
  });
});

describe("gym sessions", () => {
  it("need at least three sets in the day", () => {
    expect(GYM_SESSION_MIN_SETS).toBe(3);
    expect(isGymSession(2)).toBe(false);
    expect(isGymSession(3)).toBe(true);
  });

  it("do not count a day with fewer than three sets", () => {
    const days = setsPerDay([
      testWorkout(SUNDAY, setsOf(2, repsSet(PUSH_UP, 8))),
    ]);

    expect(days).toEqual([{ date: SUNDAY, sets: 2 }]);
    expect(sessionDays(days)).toEqual([]);
  });

  it("count a day whose workouts hold three sets together, whatever the exercises", () => {
    const days = setsPerDay([
      testWorkout(SUNDAY, [repsSet(PUSH_UP, 8)]),
      testWorkout(SUNDAY, [holdSet(PLANK, 30), repsSet(CURL, 10, 10)]),
    ]);

    expect(days).toEqual([{ date: SUNDAY, sets: 3 }]);
    expect(sessionDays(days)).toEqual([SUNDAY]);
  });

  it("count a day once, however many workouts it holds", () => {
    const days = setsPerDay([
      testWorkout(SUNDAY),
      testWorkout(SUNDAY),
      testWorkout(MONDAY),
    ]);

    expect(sessionDays(days)).toEqual([MONDAY, SUNDAY]);
  });

  it("are counted between two days, both included", () => {
    const days = setsPerDay([
      testWorkout(addDays(MONDAY, -1)),
      testWorkout(MONDAY),
      testWorkout(addDays(MONDAY, 2), [repsSet(PUSH_UP, 8)]),
      testWorkout(SUNDAY),
    ]);

    expect(sessionsBetween(days, MONDAY, SUNDAY)).toBe(2);
    expect(sessionsBetween(days, MONDAY, addDays(SUNDAY, -1))).toBe(1);
  });
});

describe("gymDaySummary", () => {
  it("is empty for a day without a workout", () => {
    expect(gymDaySummary([])).toEqual({
      workouts: 0,
      exercises: 0,
      sets: 0,
      session: false,
    });
  });

  it("counts the workouts, the distinct exercises and the sets of the day", () => {
    expect(
      gymDaySummary([
        testWorkout(SUNDAY),
        testWorkout(SUNDAY, [repsSet(PUSH_UP, 5), holdSet(PLANK, 30)]),
      ]),
    ).toEqual({ workouts: 2, exercises: 4, sets: 11, session: true });
  });
});
