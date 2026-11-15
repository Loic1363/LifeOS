import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import {
  GYM_BUILT_IN_EXERCISES,
  GYM_FIGURES,
  GYM_LOADS,
  GYM_MEASURES,
  GYM_REST_SECONDS_DEFAULT,
  GYM_SESSION_MIN_SETS,
  gymDayResponseSchema,
  gymExerciseInputSchema,
  gymExerciseSchema,
  gymOverviewResponseSchema,
  gymRoutineInputSchema,
  gymRoutineOrderInputSchema,
  gymRoutineSessionSchema,
  gymWorkoutInputSchema,
  gymWorkoutSchema,
} from "./gym.js";

function issuePaths(schema: ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

const PUSH_UP = {
  id: 1,
  name: "Push-up",
  measure: "reps",
  load: "bodyweight",
  builtIn: "pushUp",
  figure: "pushUp",
  inUse: true,
};

const CURL = {
  id: 4,
  name: "Dumbbell biceps curl",
  measure: "reps_per_side",
  load: "weighted",
  builtIn: "dumbbellBicepsCurl",
  figure: "curl",
  inUse: true,
};

const ROWING = {
  id: 7,
  name: "Rowing machine",
  measure: "seconds",
  load: "bodyweight",
  builtIn: null,
  figure: null,
  inUse: false,
};

const WORKOUT = {
  id: 12,
  day: "2026-11-15",
  routineId: 3,
  routineName: "Home routine",
  start: "18:30",
  durationSeconds: 1260,
  notes: null,
  sets: [
    { exercise: PUSH_UP, reps: 8, seconds: null, weightKg: null },
    { exercise: CURL, reps: 10, seconds: null, weightKg: 10 },
  ],
  totals: { exercises: 2, sets: 2, reps: 28, holdSeconds: 0, loadKg: 200 },
};

describe("the constants of the gym", () => {
  it("name three measures, two loads, six figures and six built-in exercises", () => {
    expect(GYM_MEASURES).toEqual(["reps", "reps_per_side", "seconds"]);
    expect(GYM_LOADS).toEqual(["bodyweight", "weighted"]);
    expect(GYM_FIGURES).toHaveLength(6);
    expect(GYM_BUILT_IN_EXERCISES).toHaveLength(6);
  });

  it("make a session of three sets and a rest of one minute by default", () => {
    expect(GYM_SESSION_MIN_SETS).toBe(3);
    expect(GYM_REST_SECONDS_DEFAULT).toBe(60);
  });
});

describe("gymExerciseSchema", () => {
  it("holds a built-in exercise with its figure and a custom one without", () => {
    expect(gymExerciseSchema.parse(CURL)).toEqual(CURL);
    expect(gymExerciseSchema.parse(ROWING)).toEqual(ROWING);
  });

  it("refuses an unknown measure, load or figure", () => {
    expect(
      issuePaths(gymExerciseSchema, { ...ROWING, measure: "metres" }),
    ).toEqual(["measure"]);
    expect(
      issuePaths(gymExerciseSchema, { ...ROWING, load: "machine" }),
    ).toEqual(["load"]);
    expect(
      issuePaths(gymExerciseSchema, { ...ROWING, figure: "lunge" }),
    ).toEqual(["figure"]);
  });
});

describe("gymExerciseInputSchema", () => {
  it("takes a name, a measure and a load, and nothing else", () => {
    const input = {
      name: "Lunge",
      measure: "reps_per_side",
      load: "bodyweight",
    };

    expect(gymExerciseInputSchema.parse(input)).toEqual(input);
    expect(
      issuePaths(gymExerciseInputSchema, { ...input, figure: "curl" }),
    ).toEqual([""]);
    expect(issuePaths(gymExerciseInputSchema, { ...input, name: "" })).toEqual([
      "name",
    ]);
    expect(
      issuePaths(gymExerciseInputSchema, { ...input, name: "x".repeat(61) }),
    ).toEqual(["name"]);
  });
});

describe("gymRoutineInputSchema", () => {
  it("rests one minute and leaves amounts empty unless told otherwise", () => {
    expect(
      gymRoutineInputSchema.parse({
        name: "Home routine",
        exercises: [{ exerciseId: 1, sets: 3, reps: 8 }],
      }),
    ).toEqual({
      name: "Home routine",
      restSeconds: 60,
      exercises: [
        { exerciseId: 1, sets: 3, reps: 8, seconds: null, weightKg: null },
      ],
    });
  });

  it("needs at least one exercise, and planned sets from 1 to 20", () => {
    expect(
      issuePaths(gymRoutineInputSchema, { name: "Empty", exercises: [] }),
    ).toEqual(["exercises"]);
    expect(
      issuePaths(gymRoutineInputSchema, {
        name: "Too many sets",
        exercises: [{ exerciseId: 1, sets: 21, reps: 8 }],
      }),
    ).toEqual(["exercises.0.sets"]);
  });

  it("keeps the rest between 5 seconds and 10 minutes", () => {
    const routine = {
      name: "Home routine",
      exercises: [{ exerciseId: 1, sets: 3, reps: 8 }],
    };

    expect(
      gymRoutineInputSchema.safeParse({ ...routine, restSeconds: 5 }).success,
    ).toBe(true);
    expect(
      gymRoutineInputSchema.safeParse({ ...routine, restSeconds: 600 }).success,
    ).toBe(true);
    expect(
      issuePaths(gymRoutineInputSchema, { ...routine, restSeconds: 4 }),
    ).toEqual(["restSeconds"]);
    expect(
      issuePaths(gymRoutineInputSchema, { ...routine, restSeconds: 601 }),
    ).toEqual(["restSeconds"]);
  });

  it("takes weights by quarter kilograms", () => {
    const withWeight = (weightKg: number): unknown => ({
      name: "Arms",
      exercises: [{ exerciseId: 4, sets: 3, reps: 10, weightKg }],
    });

    expect(gymRoutineInputSchema.safeParse(withWeight(12.25)).success).toBe(
      true,
    );
    expect(issuePaths(gymRoutineInputSchema, withWeight(12.1))).toEqual([
      "exercises.0.weightKg",
    ]);
    expect(issuePaths(gymRoutineInputSchema, withWeight(0))).toEqual([
      "exercises.0.weightKg",
    ]);
  });
});

describe("gymRoutineOrderInputSchema", () => {
  it("takes the routine identifiers in their new order", () => {
    expect(gymRoutineOrderInputSchema.parse({ routineIds: [3, 1, 2] })).toEqual(
      {
        routineIds: [3, 1, 2],
      },
    );
    expect(issuePaths(gymRoutineOrderInputSchema, { routineIds: [0] })).toEqual(
      ["routineIds.0"],
    );
  });
});

describe("gymRoutineSessionSchema", () => {
  it("holds the sets to start from, per exercise, and where they come from", () => {
    const session = {
      routineId: 3,
      name: "Home routine",
      restSeconds: 60,
      lastWorkoutDay: "2026-11-13",
      exercises: [
        {
          exercise: PUSH_UP,
          fromLastWorkout: true,
          sets: [{ reps: 8, seconds: null, weightKg: null }],
        },
        {
          exercise: CURL,
          fromLastWorkout: false,
          sets: [{ reps: 10, seconds: null, weightKg: 12 }],
        },
      ],
    };

    expect(gymRoutineSessionSchema.parse(session)).toEqual(session);
  });
});

describe("gymWorkoutInputSchema", () => {
  it("needs only its sets: no day, routine, time, duration or notes", () => {
    expect(
      gymWorkoutInputSchema.parse({ sets: [{ exerciseId: 1, reps: 8 }] }),
    ).toEqual({
      routineId: null,
      start: null,
      durationSeconds: null,
      notes: null,
      sets: [{ exerciseId: 1, reps: 8, seconds: null, weightKg: null }],
    });
  });

  it("refuses a workout without any set", () => {
    expect(issuePaths(gymWorkoutInputSchema, { sets: [] })).toEqual(["sets"]);
  });

  it("refuses a start that is not a time and a duration under a second", () => {
    const sets = [{ exerciseId: 1, reps: 8 }];

    expect(issuePaths(gymWorkoutInputSchema, { sets, start: "25:00" })).toEqual(
      ["start"],
    );
    expect(
      issuePaths(gymWorkoutInputSchema, { sets, durationSeconds: 0 }),
    ).toEqual(["durationSeconds"]);
  });
});

describe("gymWorkoutSchema", () => {
  it("holds a workout with its sets, their exercises and its totals", () => {
    expect(gymWorkoutSchema.parse(WORKOUT)).toEqual(WORKOUT);
  });

  it("refuses totals that are missing", () => {
    const { totals, ...withoutTotals } = WORKOUT;

    expect(totals.sets).toBe(2);
    expect(issuePaths(gymWorkoutSchema, withoutTotals)).toEqual(["totals"]);
  });
});

describe("gymDayResponseSchema", () => {
  it("summarises the workouts of a day and says whether it is a session", () => {
    const day = {
      date: "2026-11-15",
      workouts: [WORKOUT],
      summary: { workouts: 1, exercises: 2, sets: 2, session: false },
    };

    expect(gymDayResponseSchema.parse(day)).toEqual(day);
  });
});

describe("gymOverviewResponseSchema", () => {
  it("holds the week, the recent workouts and the progress of each exercise", () => {
    const overview = {
      date: "2026-11-15",
      week: {
        isoWeek: "2026-W46",
        from: "2026-11-09",
        to: "2026-11-15",
        sessions: 2,
        target: 3,
      },
      recentWorkouts: [WORKOUT],
      exercises: [
        {
          exercise: CURL,
          lastDay: "2026-11-15",
          bestSet: { day: "2026-11-15", reps: 10, seconds: null, weightKg: 10 },
          volumeUnit: "kg",
          weeks: [
            {
              isoWeek: "2026-W46",
              from: "2026-11-09",
              to: "2026-11-15",
              volume: 200,
              sets: 1,
            },
          ],
        },
      ],
    };

    expect(gymOverviewResponseSchema.parse(overview)).toEqual(overview);
  });

  it("refuses a weekly target under one session", () => {
    expect(
      issuePaths(gymOverviewResponseSchema, {
        date: "2026-11-15",
        week: {
          isoWeek: "2026-W46",
          from: "2026-11-09",
          to: "2026-11-15",
          sessions: 0,
          target: 0,
        },
        recentWorkouts: [],
        exercises: [],
      }),
    ).toEqual(["week.target"]);
  });
});
