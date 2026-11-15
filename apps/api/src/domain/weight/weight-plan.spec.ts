import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { EMPTY_GOALS, type Goals } from "../goals/goals.js";
import { weightPlanOf } from "./weight-plan.js";

const COMPLETE: Goals = {
  ...EMPTY_GOALS,
  planStartDate: unsafeCalendarDate(2026, 9, 1),
  planStartWeightKg: 101,
  targetWeightKg: 80,
  targetWeightDate: unsafeCalendarDate(2027, 6, 30),
};

describe("weightPlanOf", () => {
  it("gathers the start and the target of a complete plan", () => {
    expect(weightPlanOf(COMPLETE)).toEqual({
      startDate: unsafeCalendarDate(2026, 9, 1),
      startWeightKg: 101,
      targetDate: unsafeCalendarDate(2027, 6, 30),
      targetWeightKg: 80,
    });
  });

  it.each([
    "planStartDate",
    "planStartWeightKg",
    "targetWeightKg",
    "targetWeightDate",
  ] as const)("is null without %s", (field) => {
    expect(weightPlanOf({ ...COMPLETE, [field]: null })).toBeNull();
  });
});
