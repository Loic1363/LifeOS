import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import type { LoggedWeight } from "../weight/logged-weight.js";
import type { WeightPlan } from "../weight/weight-plan.js";
import { planSide, weightCandidates, weightPolarity } from "./weight-series.js";

const TODAY = unsafeCalendarDate(2026, 11, 16);
const PLAN_START = unsafeCalendarDate(2026, 11, 1);

const LOSS_PLAN: WeightPlan = {
  startDate: PLAN_START,
  startWeightKg: 101,
  targetDate: unsafeCalendarDate(2027, 11, 1),
  targetWeightKg: 80,
};

function weighIns(
  kilograms: readonly number[],
  endingOn = TODAY,
): readonly LoggedWeight[] {
  return kilograms.map((weightKg, index) => ({
    date: addDays(endingOn, index - kilograms.length + 1),
    weightKg,
  }));
}

describe("weightPolarity", () => {
  it("is toward the target", () => {
    expect(weightPolarity(101, 80)).toBe("lower");
    expect(weightPolarity(62, 68)).toBe("higher");
  });

  it("is neutral on the target, without a target or without a weight", () => {
    expect(weightPolarity(80, 80)).toBe("neutral");
    expect(weightPolarity(101, null)).toBe("neutral");
    expect(weightPolarity(null, 80)).toBe("neutral");
  });
});

describe("planSide", () => {
  it("is on plan inside the corridor or ahead of it", () => {
    expect(planSide(LOSS_PLAN, { date: PLAN_START, weightKg: 101 })).toBe(
      "onPlan",
    );
    expect(planSide(LOSS_PLAN, { date: TODAY, weightKg: 95 })).toBe("onPlan");
  });

  it("is behind plan short of the slow curve", () => {
    expect(planSide(LOSS_PLAN, { date: TODAY, weightKg: 105 })).toBe(
      "behindPlan",
    );
  });

  it("is on neither side before the plan starts", () => {
    expect(
      planSide(LOSS_PLAN, { date: addDays(PLAN_START, -1), weightKg: 101 }),
    ).toBeNull();
  });
});

describe("weightCandidates", () => {
  it("is one series of weigh-ins in order, up to today", () => {
    const [candidate] = weightCandidates(
      {
        weights: [
          ...weighIns([100.6, 100.4]),
          ...weighIns([101], addDays(TODAY, -5)),
        ],
        plan: null,
        targetWeightKg: 80,
      },
      addDays(TODAY, -1),
    );

    expect(candidate?.series.map((point) => point.value)).toEqual([101, 100.6]);
    expect(candidate?.metric).toMatchObject({
      period: "weighIn",
      polarity: "lower",
      unit: "weight",
    });
    expect(candidate?.sides).toBeUndefined();
  });

  it("takes the target of the plan before the goal target", () => {
    const [candidate] = weightCandidates(
      { weights: weighIns([90]), plan: LOSS_PLAN, targetWeightKg: 95 },
      TODAY,
    );

    expect(candidate?.metric.polarity).toBe("lower");
  });

  it("is neutral without any target", () => {
    const [candidate] = weightCandidates(
      { weights: weighIns([90]), plan: null, targetWeightKg: null },
      TODAY,
    );

    expect(candidate?.metric.polarity).toBe("neutral");
  });

  it("judges each weigh-in against the corridor when a plan exists", () => {
    const [candidate] = weightCandidates(
      {
        weights: weighIns([101, 105, 100.5], addDays(PLAN_START, 1)),
        plan: LOSS_PLAN,
        targetWeightKg: 80,
      },
      TODAY,
    );

    expect(candidate?.sides).toEqual([null, "behindPlan", "onPlan"]);
  });
});
