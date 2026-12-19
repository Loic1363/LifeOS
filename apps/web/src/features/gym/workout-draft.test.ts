import type { GymRoutineSession, GymWorkout } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  CRUNCH,
  CURL,
  PLANK,
  PUSH_UP,
  typicalWorkout,
} from "../../../test/gym-fixtures";
import {
  EMPTY_WORKOUT_DRAFT,
  amountsOf,
  draftOfSession,
  draftOfWorkout,
  holdsExercise,
  isAmountText,
  isMinutesText,
  isWeightText,
  sentWorkout,
  setCountOf,
  weightOf,
  withExercise,
  withRepeatedSet,
  withSetEdited,
  withoutSet,
  type WorkoutDraft,
} from "./workout-draft";
import { englishWording } from "../../style";

const DAY = "2026-11-15";

const SESSION: GymRoutineSession = {
  routineId: 1,
  name: "Home routine",
  restSeconds: 60,
  lastWorkoutDay: "2026-11-13",
  exercises: [
    {
      exercise: PUSH_UP,
      fromLastWorkout: true,
      sets: [
        { reps: 8, seconds: null, weightKg: null },
        { reps: 8, seconds: null, weightKg: null },
        { reps: 7, seconds: null, weightKg: null },
      ],
    },
    {
      exercise: CURL,
      fromLastWorkout: true,
      sets: [{ reps: 10, seconds: null, weightKg: 12.5 }],
    },
    {
      exercise: PLANK,
      fromLastWorkout: false,
      sets: [{ reps: null, seconds: 40, weightKg: null }],
    },
  ],
};

function amounts(draft: WorkoutDraft): (readonly [string, string, string])[] {
  return draft.blocks.flatMap((block) =>
    block.sets.map(
      (set) => [block.exercise.name, set.amount, set.weight] as const,
    ),
  );
}

function sent(draft: WorkoutDraft) {
  const result = sentWorkout(draft, DAY, englishWording);
  if (!result.ok) {
    throw new Error(`The draft was held back: ${result.reason}`);
  }
  return result.input;
}

describe("a draft from a routine session", () => {
  const draft = draftOfSession(SESSION, englishWording);

  it("holds the exercises of the routine with the amounts of last time", () => {
    expect(draft.routineId).toBe(1);
    expect(draft.routineName).toBe("Home routine");
    expect(amounts(draft)).toEqual([
      ["Push-up", "8", ""],
      ["Push-up", "8", ""],
      ["Push-up", "7", ""],
      ["Dumbbell biceps curl", "10", "12.5"],
      ["Plank", "40", ""],
    ]);
    expect(setCountOf(draft)).toBe(5);
  });

  it("is sent as it is, each set after the other, on the day of the panel", () => {
    expect(sent(draft)).toEqual({
      day: DAY,
      routineId: 1,
      start: null,
      durationSeconds: null,
      notes: null,
      sets: [
        { exerciseId: PUSH_UP.id, reps: 8, seconds: null, weightKg: null },
        { exerciseId: PUSH_UP.id, reps: 8, seconds: null, weightKg: null },
        { exerciseId: PUSH_UP.id, reps: 7, seconds: null, weightKg: null },
        { exerciseId: CURL.id, reps: 10, seconds: null, weightKg: 12.5 },
        { exerciseId: PLANK.id, reps: null, seconds: 40, weightKg: null },
      ],
    });
  });

  it("gives every block and every set its own key", () => {
    const keys = [
      ...draft.blocks.map((block) => block.key),
      ...draft.blocks.flatMap((block) => block.sets.map((set) => set.key)),
    ];

    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("a draft from a stored workout", () => {
  it("groups the sets by exercise, in the order the exercises first appear", () => {
    const draft = draftOfWorkout(typicalWorkout(), englishWording);

    expect(
      draft.blocks.map((block) => [block.exercise.name, block.sets.length]),
    ).toEqual([
      ["Push-up", 3],
      ["Crunch", 3],
      ["Dumbbell biceps curl", 3],
    ]);
  });

  it("keeps the routine, the start, the notes and the duration in minutes", () => {
    const workout: GymWorkout = {
      ...typicalWorkout(),
      routineId: 2,
      routineName: "Home routine",
      start: "18:30",
      durationSeconds: 1290,
      notes: "Felt strong",
    };

    expect(draftOfWorkout(workout, englishWording)).toMatchObject({
      routineId: 2,
      routineName: "Home routine",
      start: "18:30",
      durationMinutes: "22",
      notes: "Felt strong",
    });
    expect(sent(draftOfWorkout(workout, englishWording))).toMatchObject({
      start: "18:30",
      durationSeconds: 1320,
      notes: "Felt strong",
    });
  });

  it("gathers interleaved sets of the same exercise into one block", () => {
    const workout = typicalWorkout();
    const first = workout.sets[0];
    const last = workout.sets[8];
    if (first === undefined || last === undefined) {
      throw new Error("The fixture has nine sets");
    }

    const draft = draftOfWorkout(
      { ...workout, sets: [first, last, first] },
      englishWording,
    );

    expect(draft.blocks.map((block) => block.sets.length)).toEqual([2, 1]);
  });
});

describe("editing a draft", () => {
  it("adds an exercise with one empty set, once", () => {
    const once = withExercise(EMPTY_WORKOUT_DRAFT, CRUNCH);
    const twice = withExercise(once, CRUNCH);

    expect(amounts(once)).toEqual([["Crunch", "", ""]]);
    expect(twice).toBe(once);
    expect(holdsExercise(once, CRUNCH.id)).toBe(true);
    expect(holdsExercise(once, CURL.id)).toBe(false);
  });

  it("repeats the previous set when a set is added", () => {
    const draft = draftOfSession(SESSION, englishWording);
    const curls = draft.blocks[1];
    if (curls === undefined) {
      throw new Error("The curl block is missing");
    }

    const repeated = withRepeatedSet(draft, curls.key);

    expect(amounts(repeated).filter(([name]) => name.includes("curl"))).toEqual(
      [
        ["Dumbbell biceps curl", "10", "12.5"],
        ["Dumbbell biceps curl", "10", "12.5"],
      ],
    );
    expect(repeated.blocks[1]?.sets[1]?.key).not.toBe(curls.sets[0]?.key);
  });

  it("edits the amount or the weight of one set", () => {
    const draft = draftOfSession(SESSION, englishWording);
    const curls = draft.blocks[1];
    const set = curls?.sets[0];
    if (curls === undefined || set === undefined) {
      throw new Error("The curl set is missing");
    }

    const edited = withSetEdited(draft, curls.key, set.key, { weight: "12" });

    expect(amounts(edited)[3]).toEqual(["Dumbbell biceps curl", "10", "12"]);
    expect(amounts(edited)[0]).toEqual(["Push-up", "8", ""]);
  });

  it("removes a set, and the exercise with its last set", () => {
    const draft = draftOfSession(SESSION, englishWording);
    const pushUps = draft.blocks[0];
    const plank = draft.blocks[2];
    if (pushUps === undefined || plank === undefined) {
      throw new Error("The blocks are missing");
    }

    const withoutOnePushUp = withoutSet(
      draft,
      pushUps.key,
      pushUps.sets[2]?.key ?? "",
    );
    const withoutPlank = withoutSet(
      withoutOnePushUp,
      plank.key,
      plank.sets[0]?.key ?? "",
    );

    expect(setCountOf(withoutOnePushUp)).toBe(4);
    expect(withoutPlank.blocks.map((block) => block.exercise.name)).toEqual([
      "Push-up",
      "Dumbbell biceps curl",
    ]);
  });
});

describe("what is typed in a set", () => {
  it("is digits for repetitions and seconds", () => {
    expect(isAmountText("")).toBe(true);
    expect(isAmountText("120")).toBe(true);
    expect(isAmountText("12a")).toBe(false);
    expect(isAmountText("12.5")).toBe(false);
  });

  it("is a number with at most two decimals for a weight, comma accepted", () => {
    expect(isWeightText("12.25")).toBe(true);
    expect(isWeightText("12,5")).toBe(true);
    expect(isWeightText("12.255")).toBe(false);
    expect(isWeightText("1000")).toBe(false);
    expect(weightOf("12,5")).toBe(12.5);
    expect(weightOf("12.3")).toBeNull();
    expect(weightOf("0")).toBeNull();
    expect(weightOf("")).toBeNull();
  });

  it("is digits for the minutes of a duration", () => {
    expect(isMinutesText("20")).toBe(true);
    expect(isMinutesText("2h")).toBe(false);
  });

  it("becomes repetitions, seconds and a weight according to the exercise", () => {
    expect(amountsOf(PUSH_UP, { amount: "8", weight: "" })).toEqual({
      reps: 8,
      seconds: null,
      weightKg: null,
    });
    expect(amountsOf(CURL, { amount: "10", weight: "10" })).toEqual({
      reps: 10,
      seconds: null,
      weightKg: 10,
    });
    expect(amountsOf(PLANK, { amount: "40", weight: "" })).toEqual({
      reps: null,
      seconds: 40,
      weightKg: null,
    });
    expect(amountsOf(CURL, { amount: "10", weight: "" })).toBeNull();
    expect(amountsOf(PUSH_UP, { amount: "0", weight: "" })).toBeNull();
    expect(amountsOf(PLANK, { amount: "3601", weight: "" })).toBeNull();
  });
});

describe("holding a draft back", () => {
  it("does not send a workout without a set", () => {
    expect(sentWorkout(EMPTY_WORKOUT_DRAFT, DAY, englishWording)).toMatchObject(
      {
        ok: false,
        reason: "Add an exercise to save the workout",
      },
    );
  });

  it("does not send a workout with an unfinished set, and names that set", () => {
    const draft = withExercise(draftOfSession(SESSION, englishWording), CRUNCH);
    const unfinished = draft.blocks[3]?.sets[0]?.key;

    const result = sentWorkout(draft, DAY, englishWording);

    expect(result).toMatchObject({
      ok: false,
      reason: "Fill in every set to save the workout",
    });
    expect(result.ok ? [] : [...result.invalidSets]).toEqual([unfinished]);
  });

  it("explains the weight step when a weight is not a quarter kilogram", () => {
    const draft = draftOfSession(SESSION, englishWording);
    const curls = draft.blocks[1];
    const edited = withSetEdited(
      draft,
      curls?.key ?? "",
      curls?.sets[0]?.key ?? "",
      { weight: "12.3" },
    );

    expect(sentWorkout(edited, DAY, englishWording)).toMatchObject({
      ok: false,
      reason: "Weights go by 0.25 kg, from 0.25 to 500",
    });
  });

  it("does not send a duration that is not a number of minutes within a day", () => {
    const draft = draftOfSession(SESSION, englishWording);

    expect(
      sentWorkout({ ...draft, durationMinutes: "0" }, DAY, englishWording),
    ).toMatchObject({
      ok: false,
      reason: "The duration is a whole number of minutes",
    });
    expect(
      sentWorkout({ ...draft, durationMinutes: "1441" }, DAY, englishWording),
    ).toMatchObject({
      ok: false,
      reason: "The duration is a whole number of minutes",
    });
    expect(sent({ ...draft, durationMinutes: "20" }).durationSeconds).toBe(
      1200,
    );
  });

  it("sends blank notes as none and trims the others", () => {
    const draft = draftOfSession(SESSION, englishWording);

    expect(sent({ ...draft, notes: "   " }).notes).toBeNull();
    expect(sent({ ...draft, notes: " Easy day " }).notes).toBe("Easy day");
  });
});
