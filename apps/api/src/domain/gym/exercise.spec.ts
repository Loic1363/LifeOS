import { describe, expect, it } from "vitest";
import {
  BENCH_PRESS,
  CURL,
  PLANK,
  PUSH_UP,
} from "../../../test/gym-records.js";
import {
  BUILT_IN_EXERCISES,
  createExerciseDetails,
  exercisesById,
  isBuiltIn,
  keepsItsKind,
  normalizeExerciseName,
} from "./exercise.js";

describe("built-in exercises", () => {
  it("are the six of the figures, each with its measure, load and figure", () => {
    expect(
      BUILT_IN_EXERCISES.map(({ key, measure, load, figure }) => [
        key,
        measure,
        load,
        figure,
      ]),
    ).toEqual([
      ["pushUp", "reps", "bodyweight", "pushUp"],
      ["elevatedPushUp", "reps", "bodyweight", "elevatedPushUp"],
      ["bodyweightSquat", "reps", "bodyweight", "squat"],
      ["dumbbellBicepsCurl", "reps_per_side", "weighted", "curl"],
      ["plank", "seconds", "bodyweight", "plank"],
      ["crunch", "reps", "bodyweight", "crunch"],
    ]);
  });

  it("are told apart from custom exercises by their key", () => {
    expect(isBuiltIn(PUSH_UP)).toBe(true);
    expect(isBuiltIn(BENCH_PRESS)).toBe(false);
  });
});

describe("createExerciseDetails", () => {
  it("keeps a name with its spaces tidied, a measure and a load", () => {
    expect(
      createExerciseDetails({
        name: "  Bench   press ",
        measure: "reps",
        load: "weighted",
      }),
    ).toEqual({
      ok: true,
      value: { name: "Bench press", measure: "reps", load: "weighted" },
    });
  });

  it("accepts a machine or a barbell as a weighted exercise in plain repetitions", () => {
    for (const name of ["Leg press machine", "Barbell squat"]) {
      expect(
        createExerciseDetails({ name, measure: "reps", load: "weighted" }).ok,
      ).toBe(true);
    }
  });

  it("refuses a blank or overlong name, an unknown measure and an unknown load", () => {
    const result = createExerciseDetails({
      name: "   ",
      measure: "metres",
      load: "machine",
    });

    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.issues.map((issue) => issue.path)).toEqual([
      ["name"],
      ["measure"],
      ["load"],
    ]);
    expect(
      createExerciseDetails({
        name: "x".repeat(61),
        measure: "reps",
        load: "bodyweight",
      }).ok,
    ).toBe(false);
  });
});

describe("exercise names", () => {
  it("are compared without case, accents or extra spaces", () => {
    expect(normalizeExerciseName("  Développé   Couché ")).toBe(
      "developpe couche",
    );
  });
});

describe("the kind of an exercise", () => {
  it("is its measure and its load", () => {
    expect(keepsItsKind(CURL, { ...CURL, name: "Curl" })).toBe(true);
    expect(keepsItsKind(CURL, { ...CURL, measure: "reps" })).toBe(false);
    expect(keepsItsKind(PLANK, { ...PLANK, load: "weighted" })).toBe(false);
  });
});

describe("exercisesById", () => {
  it("finds an exercise by its identifier", () => {
    const exercises = exercisesById([PUSH_UP, CURL]);

    expect(exercises.get(CURL.id)).toBe(CURL);
    expect(exercises.get(999)).toBeUndefined();
  });
});
