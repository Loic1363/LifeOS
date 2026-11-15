import { describe, expect, it } from "vitest";
import {
  MEMO_MAX_LENGTH,
  normalizeMemo,
  validateScore,
  validateWeightKg,
} from "./day-fields.js";

describe("the weight of a day", () => {
  it("is optional", () => {
    expect(validateWeightKg(null, ["weightKg"])).toEqual({
      ok: true,
      value: null,
    });
  });

  it.each([20, 20.01, 82.45, 299.99, 300])("accepts %f kg", (weight) => {
    expect(validateWeightKg(weight, ["weightKg"])).toEqual({
      ok: true,
      value: weight,
    });
  });

  it.each([19.99, 0, -1, 300.01, 400])("refuses %f kg", (weight) => {
    expect(validateWeightKg(weight, ["weightKg"]).ok).toBe(false);
  });

  it("refuses a weight with more than two decimals", () => {
    expect(validateWeightKg(82.456, ["weightKg"]).ok).toBe(false);
    expect(validateWeightKg(82.4, ["weightKg"]).ok).toBe(true);
  });

  it("refuses a value that is not a finite number", () => {
    expect(validateWeightKg(Number.NaN, ["weightKg"]).ok).toBe(false);
    expect(validateWeightKg(Number.POSITIVE_INFINITY, ["weightKg"]).ok).toBe(
      false,
    );
  });

  it("names the field and its bounds in the message", () => {
    const result = validateWeightKg(400, ["weightKg"]);

    expect(result.ok ? [] : result.issues).toEqual([
      {
        path: ["weightKg"],
        message:
          "weightKg must be a number with at most 2 decimals between 20.00 and 300.00",
      },
    ]);
  });
});

describe("the mood and energy scores of a day", () => {
  it("are optional", () => {
    expect(validateScore(null, ["mood"])).toEqual({ ok: true, value: null });
  });

  it.each([1, 2, 3, 4, 5])("accepts the score %i", (score) => {
    expect(validateScore(score, ["mood"])).toEqual({ ok: true, value: score });
  });

  it.each([0, 6, -1, 2.5])("refuses the score %f", (score) => {
    expect(validateScore(score, ["energy"]).ok).toBe(false);
  });

  it("names the field it was given", () => {
    const result = validateScore(6, ["energy"]);

    expect(result.ok ? [] : result.issues).toEqual([
      {
        path: ["energy"],
        message: "energy must be a whole number between 1 and 5",
      },
    ]);
  });
});

describe("the memo of a day", () => {
  it("is optional", () => {
    expect(normalizeMemo(null, ["memo"])).toEqual({ ok: true, value: null });
  });

  it("is trimmed", () => {
    expect(normalizeMemo("  a good day  ", ["memo"])).toEqual({
      ok: true,
      value: "a good day",
    });
  });

  it("is nothing when it holds only blank space", () => {
    expect(normalizeMemo("   ", ["memo"])).toEqual({ ok: true, value: null });
    expect(normalizeMemo("", ["memo"])).toEqual({ ok: true, value: null });
  });

  it("accepts 2000 characters and refuses 2001", () => {
    expect(normalizeMemo("x".repeat(MEMO_MAX_LENGTH), ["memo"]).ok).toBe(true);
    expect(normalizeMemo("x".repeat(MEMO_MAX_LENGTH + 1), ["memo"])).toEqual({
      ok: false,
      issues: [{ path: ["memo"], message: "must be at most 2000 characters" }],
    });
  });

  it("keeps line breaks inside the text", () => {
    expect(normalizeMemo("first\nsecond", ["memo"])).toEqual({
      ok: true,
      value: "first\nsecond",
    });
  });
});
