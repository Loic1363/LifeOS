import type { GymExerciseProgress } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  CURL,
  HOME_ROUTINE,
  PLANK,
  PUSH_UP,
  typicalWorkout,
} from "../../../test/gym-fixtures";
import {
  amountLabelOf,
  amountUnitOf,
  figureLabelOf,
  figureOf,
  sideNounOf,
} from "./gym-labels";
import {
  EMPTY_ROUTINE_DRAFT,
  EXERCISE_NEEDED,
  NAME_NEEDED,
  PLAN_INCOMPLETE,
  REST_HINT,
  draftOfRoutine,
  sentRoutine,
  withPlanned,
  withPlannedEdited,
  withPlannedMoved,
  withoutPlanned,
} from "./routine-draft";
import {
  NEVER_DONE,
  NO_DURATION,
  WORKOUT_WITHOUT_ROUTINE,
  bestSetText,
  chosenProgress,
  progressOptions,
  recentWorkout,
  routineCard,
  volumeBars,
  volumeSummary,
  volumeTick,
  weekHeadline,
} from "./gym-view";
import { englishWording } from "../../style";

const CUSTOM = {
  ...PUSH_UP,
  id: 30,
  name: "Lunge",
  builtIn: null,
  figure: null,
};

const CURL_PROGRESS: GymExerciseProgress = {
  exercise: CURL,
  lastDay: "2026-11-13",
  bestSet: { day: "2026-10-21", reps: 10, seconds: null, weightKg: 12 },
  volumeUnit: "kg",
  weeks: [
    {
      isoWeek: "2026-W45",
      from: "2026-11-02",
      to: "2026-11-08",
      volume: 600,
      sets: 3,
    },
    {
      isoWeek: "2026-W46",
      from: "2026-11-09",
      to: "2026-11-15",
      volume: 0,
      sets: 0,
    },
  ],
};

describe("exercise labels", () => {
  it("draw a built-in exercise with its figure and a custom one with the neutral figure", () => {
    expect(figureOf(CURL)).toBe("curl");
    expect(figureOf(CUSTOM)).toBeNull();
    expect(figureLabelOf(CURL, englishWording)).toBe("Dumbbell biceps curl");
    expect(figureLabelOf(CUSTOM, englishWording)).toBe("Lunge, no drawing");
  });

  it('count the curl "per arm" and other exercises per side', () => {
    expect(sideNounOf(CURL, englishWording)).toBe("arm");
    expect(
      sideNounOf({ ...CUSTOM, measure: "reps_per_side" }, englishWording),
    ).toBe("side");
    expect(sideNounOf(PUSH_UP, englishWording)).toBeNull();
  });

  it("label the amount field after the measure", () => {
    expect(amountLabelOf(PUSH_UP, englishWording)).toBe("Reps");
    expect(amountLabelOf(CURL, englishWording)).toBe("Reps per arm");
    expect(amountLabelOf(PLANK, englishWording)).toBe("Seconds");
    expect(amountUnitOf(PUSH_UP, englishWording)).toBe("reps");
    expect(amountUnitOf(CURL, englishWording)).toBe("per arm");
    expect(amountUnitOf(PLANK, englishWording)).toBe("s");
  });
});

describe("the week of the Gym page", () => {
  it("sets the sessions against the target, over the week", () => {
    expect(
      weekHeadline({
        isoWeek: "2026-W46",
        from: "2026-11-09",
        to: "2026-11-15",
        sessions: 2,
        target: 3,
      }),
    ).toEqual({
      sessions: "2 of 3 sessions",
      span: "This week · Mon–Sun",
      fraction: 2 / 3,
    });
  });

  it("never fills the bar beyond the target", () => {
    expect(
      weekHeadline({
        isoWeek: "2026-W46",
        from: "2026-11-09",
        to: "2026-11-15",
        sessions: 5,
        target: 3,
      }).fraction,
    ).toBe(1);
  });
});

describe("a routine card", () => {
  it("summarises the plan and says the routine was never done", () => {
    const card = routineCard(HOME_ROUTINE);

    expect(card.summary).toBe("3 exercises · 9 sets · rest 60 s");
    expect(card.lastDone).toBe(NEVER_DONE);
    expect(card.plan.map((line) => [line.name, line.plan])).toEqual([
      ["Push-up", "3 × 8"],
      ["Crunch", "3 × 10"],
      ["Dumbbell biceps curl", "3 × 10 · per arm · 10 kg"],
    ]);
  });

  it("says when the routine was last done", () => {
    expect(
      routineCard({ ...HOME_ROUTINE, lastWorkoutDay: "2026-11-11" }).lastDone,
    ).toBe("Last done 11 Nov");
  });
});

describe("a recent workout", () => {
  it("gives the date, the routine, the size and the duration", () => {
    const recent = recentWorkout(
      typicalWorkout({
        routineName: "Home routine",
        routineId: 1,
        durationSeconds: 1260,
      }),
    );

    expect(recent).toMatchObject({
      date: "Sun 15 Nov",
      title: "Home routine",
      size: "3 exercises · 9 sets",
      duration: "21 min",
    });
    expect(recent.label).toBe(
      "Open the workout of Sun 15 Nov: Home routine, 3 exercises · 9 sets",
    );
  });

  it('is a "Workout" without a routine and shows a dash without a duration', () => {
    expect(recentWorkout(typicalWorkout())).toMatchObject({
      title: WORKOUT_WITHOUT_ROUTINE,
      duration: NO_DURATION,
    });
    expect(NO_DURATION).toBe("—");
  });
});

describe("the progress of an exercise", () => {
  it("offers every exercise done and shows the first one until another is chosen", () => {
    const plank: GymExerciseProgress = { ...CURL_PROGRESS, exercise: PLANK };

    expect(progressOptions([CURL_PROGRESS, plank])).toEqual([
      {
        label: "Exercise",
        options: [
          { value: "4", label: "Dumbbell biceps curl" },
          { value: "5", label: "Plank" },
        ],
      },
    ]);
    expect(chosenProgress([CURL_PROGRESS, plank], null)).toBe(CURL_PROGRESS);
    expect(chosenProgress([CURL_PROGRESS, plank], PLANK.id)).toBe(plank);
    expect(chosenProgress([CURL_PROGRESS], 999)).toBe(CURL_PROGRESS);
    expect(chosenProgress([], null)).toBeNull();
  });

  it("describes the best set with its day", () => {
    expect(bestSetText(CURL_PROGRESS)).toBe(
      "20 reps · 10 per arm · 12 kg on 21 Oct",
    );
    expect(
      bestSetText({
        ...CURL_PROGRESS,
        exercise: PLANK,
        bestSet: { day: "2026-11-13", reps: null, seconds: 55, weightKg: null },
      }),
    ).toBe("55 s on 13 Nov");
  });

  it("draws one bar per week with its volume and its sets", () => {
    expect(volumeBars(CURL_PROGRESS)).toEqual([
      {
        key: "2026-W45",
        label: "W45",
        title: "W45 · 2 Nov – 8 Nov",
        value: 600,
        valueText: "600 kg · 3 sets",
      },
      {
        key: "2026-W46",
        label: "W46",
        title: "W46 · 9 Nov – 15 Nov",
        value: 0,
        valueText: "No set",
      },
    ]);
  });

  it("summarises the weeks in a sentence and labels the scale in the unit", () => {
    expect(volumeSummary(CURL_PROGRESS)).toBe(
      "Dumbbell biceps curl over 2 weeks: 600 kg in 1 week with a set. This week 0 kg.",
    );
    expect(volumeTick(CURL_PROGRESS)(1500)).toBe("1,500 kg");
  });
});

describe("a routine draft", () => {
  it("starts empty with a rest of one minute", () => {
    expect(EMPTY_ROUTINE_DRAFT).toEqual({
      name: "",
      restSeconds: "60",
      exercises: [],
    });
  });

  it("is sent back as the routine it was made from", () => {
    expect(sentRoutine(draftOfRoutine(HOME_ROUTINE))).toEqual({
      ok: true,
      input: {
        name: "Home routine",
        restSeconds: 60,
        exercises: [
          { exerciseId: 1, sets: 3, reps: 8, seconds: null, weightKg: null },
          { exerciseId: 6, sets: 3, reps: 10, seconds: null, weightKg: null },
          { exerciseId: 4, sets: 3, reps: 10, seconds: null, weightKg: 10 },
        ],
      },
    });
  });

  it("adds an exercise once, with three sets to fill in", () => {
    const draft = withPlanned(EMPTY_ROUTINE_DRAFT, PLANK);

    expect(draft.exercises.map(({ sets, amount }) => [sets, amount])).toEqual([
      ["3", ""],
    ]);
    expect(withPlanned(draft, PLANK)).toBe(draft);
  });

  it("moves an exercise up or down and leaves the ends where they are", () => {
    const draft = draftOfRoutine(HOME_ROUTINE);
    const [first, second, third] = draft.exercises;
    const names = (exercises: typeof draft.exercises) =>
      exercises.map((planned) => planned.exercise.name);

    expect(
      names(withPlannedMoved(draft, third?.key ?? "", -1).exercises),
    ).toEqual(["Push-up", "Dumbbell biceps curl", "Crunch"]);
    expect(
      names(withPlannedMoved(draft, first?.key ?? "", 1).exercises),
    ).toEqual(["Crunch", "Push-up", "Dumbbell biceps curl"]);
    expect(withPlannedMoved(draft, first?.key ?? "", -1)).toBe(draft);
    expect(withPlannedMoved(draft, third?.key ?? "", 1)).toBe(draft);
    expect(second?.exercise.name).toBe("Crunch");
  });

  it("edits and removes a planned exercise", () => {
    const draft = draftOfRoutine(HOME_ROUTINE);
    const curl = draft.exercises[2];
    const heavier = withPlannedEdited(draft, curl?.key ?? "", { weight: "12" });
    const result = sentRoutine(heavier);

    expect(result.ok && result.input.exercises[2]?.weightKg).toBe(12);
    expect(withoutPlanned(draft, curl?.key ?? "").exercises).toHaveLength(2);
  });

  it("is held back without a name, with a rest out of range, without an exercise or with an unfinished plan", () => {
    const draft = draftOfRoutine(HOME_ROUTINE);

    expect(sentRoutine({ ...draft, name: "  " })).toEqual({
      ok: false,
      reason: NAME_NEEDED,
    });
    expect(sentRoutine({ ...draft, restSeconds: "4" })).toEqual({
      ok: false,
      reason: REST_HINT,
    });
    expect(sentRoutine({ ...draft, exercises: [] })).toEqual({
      ok: false,
      reason: EXERCISE_NEEDED,
    });
    expect(sentRoutine(withPlanned(draft, PLANK))).toEqual({
      ok: false,
      reason: PLAN_INCOMPLETE,
    });
    expect(
      sentRoutine(
        withPlannedEdited(draft, draft.exercises[2]?.key ?? "", { weight: "" }),
      ),
    ).toEqual({ ok: false, reason: PLAN_INCOMPLETE });
  });
});
