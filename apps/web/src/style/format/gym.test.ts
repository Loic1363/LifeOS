import { describe, expect, it } from "vitest";
import {
  NO_WORKOUT,
  formatExerciseCount,
  formatGymDay,
  formatGymVolume,
  formatHold,
  formatLoad,
  formatPlannedSets,
  formatReps,
  formatRepsPerSide,
  formatRestSeconds,
  formatSessions,
  formatSet,
  formatSetAmount,
  formatSetCount,
  formatWorkoutCount,
  formatWorkoutDuration,
  formatWorkoutSize,
} from "./gym";

const noSide = { sideNoun: null };

describe("set formats", () => {
  it("count repetitions, one or several", () => {
    expect(formatReps(1)).toBe("1 rep");
    expect(formatReps(8)).toBe("8 reps");
  });

  it("show both sides of an exercise counted per side", () => {
    expect(formatRepsPerSide(10, "arm")).toBe("20 reps · 10 per arm");
    expect(formatRepsPerSide(6, "side")).toBe("12 reps · 6 per side");
  });

  it("show a hold in seconds", () => {
    expect(formatHold(40)).toBe("40 s");
  });

  it("describe a set by its amount, then its weight", () => {
    expect(
      formatSet({ reps: 8, seconds: null, weightKg: null, ...noSide }),
    ).toBe("8 reps");
    expect(
      formatSet({ reps: 10, seconds: null, weightKg: 10, sideNoun: "arm" }),
    ).toBe("20 reps · 10 per arm · 10 kg");
    expect(
      formatSet({ reps: null, seconds: 45, weightKg: null, ...noSide }),
    ).toBe("45 s");
    expect(
      formatSet({ reps: 5, seconds: null, weightKg: 62.5, ...noSide }),
    ).toBe("5 reps · 62.5 kg");
    expect(
      formatSetAmount({ reps: 5, seconds: null, weightKg: 62.5, ...noSide }),
    ).toBe("5 reps");
  });

  it("describe planned sets as sets times the amount", () => {
    expect(
      formatPlannedSets(3, {
        reps: 8,
        seconds: null,
        weightKg: null,
        ...noSide,
      }),
    ).toBe("3 × 8");
    expect(
      formatPlannedSets(3, {
        reps: 10,
        seconds: null,
        weightKg: 12,
        sideNoun: "arm",
      }),
    ).toBe("3 × 10 · per arm · 12 kg");
    expect(
      formatPlannedSets(2, {
        reps: null,
        seconds: 40,
        weightKg: null,
        ...noSide,
      }),
    ).toBe("2 × 40 s");
  });
});

describe("workout formats", () => {
  it("count exercises, sets and workouts", () => {
    expect(formatExerciseCount(1)).toBe("1 exercise");
    expect(formatSetCount(9)).toBe("9 sets");
    expect(formatWorkoutCount(2)).toBe("2 workouts");
    expect(formatWorkoutSize(3, 9)).toBe("3 exercises · 9 sets");
  });

  it("summarise a day, naming the workouts only when there are several", () => {
    expect(formatGymDay({ exercises: 3, sets: 9, workouts: 1 })).toBe(
      "3 exercises · 9 sets",
    );
    expect(formatGymDay({ exercises: 3, sets: 9, workouts: 2 })).toBe(
      "3 exercises · 9 sets · 2 workouts",
    );
    expect(formatGymDay({ exercises: 0, sets: 0, workouts: 0 })).toBe(
      NO_WORKOUT,
    );
    expect(NO_WORKOUT).toBe("No workout");
  });

  it("set the sessions of the week against the target", () => {
    expect(formatSessions(2, 3)).toBe("2 of 3 sessions");
    expect(formatSessions(0, 1)).toBe("0 of 1 session");
  });

  it("group the thousands of a load and keep quarter kilograms", () => {
    expect(formatLoad(600)).toBe("600 kg");
    expect(formatLoad(1392)).toBe("1,392 kg");
    expect(formatLoad(12.25)).toBe("12.25 kg");
  });

  it("show a duration in minutes, or in seconds under a minute", () => {
    expect(formatWorkoutDuration(1260)).toBe("21 min");
    expect(formatWorkoutDuration(45)).toBe("45 s");
    expect(formatWorkoutDuration(3900)).toBe("1 h 5 min");
  });

  it("show a volume in its unit", () => {
    expect(formatGymVolume(600, "kg")).toBe("600 kg");
    expect(formatGymVolume(24, "reps")).toBe("24 reps");
    expect(formatGymVolume(40, "seconds")).toBe("40 s");
    expect(formatGymVolume(125, "seconds")).toBe("2 min 05 s");
  });

  it("name the rest between two sets", () => {
    expect(formatRestSeconds(60)).toBe("Rest 60 s");
  });
});
