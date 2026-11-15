import { describe, expect, it } from "vitest";
import {
  BENCH_PRESS,
  CRUNCH,
  CURL,
  PLANK,
  PUSH_UP,
} from "../../../test/gym-records.js";
import type { Validated } from "../validation/issue.js";
import {
  type SetAmounts,
  holdSecondsOf,
  loadKgOf,
  repetitionsOf,
  sameAmounts,
  validateSetAmounts,
} from "./set-amounts.js";

const amounts = (
  reps: number | null,
  seconds: number | null = null,
  weightKg: number | null = null,
): SetAmounts => ({ reps, seconds, weightKg });

function issuesOf(result: Validated<SetAmounts>): string[] {
  return result.ok
    ? []
    : result.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}

describe("validateSetAmounts", () => {
  it("takes repetitions for a bodyweight exercise", () => {
    expect(validateSetAmounts(PUSH_UP, amounts(8))).toEqual({
      ok: true,
      value: amounts(8),
    });
  });

  it("takes repetitions per side and a weight for the curl", () => {
    expect(validateSetAmounts(CURL, amounts(10, null, 10))).toEqual({
      ok: true,
      value: amounts(10, null, 10),
    });
  });

  it("takes seconds for the plank", () => {
    expect(validateSetAmounts(PLANK, amounts(null, 40))).toEqual({
      ok: true,
      value: amounts(null, 40),
    });
  });

  it("needs repetitions for an exercise counted in repetitions and refuses seconds", () => {
    expect(issuesOf(validateSetAmounts(CRUNCH, amounts(null, 30)))).toEqual([
      "reps: is required for an exercise counted in repetitions",
      "seconds: must be empty for an exercise counted in repetitions",
    ]);
  });

  it("needs seconds for an exercise measured in seconds and refuses repetitions", () => {
    expect(issuesOf(validateSetAmounts(PLANK, amounts(12)))).toEqual([
      "seconds: is required for an exercise measured in seconds",
      "reps: must be empty for an exercise measured in seconds",
    ]);
  });

  it("needs a weight for a weighted exercise and refuses one for a bodyweight exercise", () => {
    expect(issuesOf(validateSetAmounts(CURL, amounts(10)))).toEqual([
      "weightKg: is required for a weighted exercise",
    ]);
    expect(issuesOf(validateSetAmounts(PUSH_UP, amounts(8, null, 5)))).toEqual([
      "weightKg: must be empty for a bodyweight exercise",
    ]);
  });

  it("keeps repetitions from 1 to 999 and seconds from 1 to 3600, in whole numbers", () => {
    for (const reps of [0, 1000, 8.5]) {
      expect(validateSetAmounts(PUSH_UP, amounts(reps)).ok).toBe(false);
    }
    for (const seconds of [0, 3601, 30.5]) {
      expect(validateSetAmounts(PLANK, amounts(null, seconds)).ok).toBe(false);
    }
    expect(validateSetAmounts(PUSH_UP, amounts(999)).ok).toBe(true);
    expect(validateSetAmounts(PLANK, amounts(null, 3600)).ok).toBe(true);
  });

  it("takes weights by quarter kilograms, from 0.25 to 500", () => {
    for (const weightKg of [0.25, 10, 12.5, 12.25, 500]) {
      expect(
        validateSetAmounts(CURL, amounts(10, null, weightKg)).ok,
        String(weightKg),
      ).toBe(true);
    }
    for (const weightKg of [0, 0.1, 12.3, 500.25, Number.NaN]) {
      expect(
        validateSetAmounts(CURL, amounts(10, null, weightKg)).ok,
        String(weightKg),
      ).toBe(false);
    }
  });

  it("reports under the path it is given", () => {
    expect(
      issuesOf(validateSetAmounts(CURL, amounts(10), ["sets", "2"])),
    ).toEqual(["sets.2.weightKg: is required for a weighted exercise"]);
  });
});

describe("what a set counts", () => {
  it("counts the repetitions of a bodyweight set and no load", () => {
    expect(repetitionsOf(PUSH_UP, amounts(8))).toBe(8);
    expect(loadKgOf(PUSH_UP, amounts(8))).toBe(0);
    expect(holdSecondsOf(PUSH_UP, amounts(8))).toBe(0);
  });

  it("counts both arms of the curl: 10 per arm at 10 kg is 20 repetitions and 200 kg", () => {
    expect(repetitionsOf(CURL, amounts(10, null, 10))).toBe(20);
    expect(loadKgOf(CURL, amounts(10, null, 10))).toBe(200);
  });

  it("counts a barbell or a machine once: repetitions times the weight entered", () => {
    expect(repetitionsOf(BENCH_PRESS, amounts(5, null, 60))).toBe(5);
    expect(loadKgOf(BENCH_PRESS, amounts(5, null, 60))).toBe(300);
  });

  it("counts the seconds of a hold, and neither repetitions nor load", () => {
    expect(holdSecondsOf(PLANK, amounts(null, 45))).toBe(45);
    expect(repetitionsOf(PLANK, amounts(null, 45))).toBe(0);
    expect(loadKgOf(PLANK, amounts(null, 45))).toBe(0);
  });
});

describe("sameAmounts", () => {
  it("compares repetitions, seconds and weight", () => {
    expect(sameAmounts(amounts(10, null, 10), amounts(10, null, 10))).toBe(
      true,
    );
    expect(sameAmounts(amounts(10, null, 10), amounts(10, null, 12))).toBe(
      false,
    );
  });
});
