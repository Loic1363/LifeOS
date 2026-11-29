import { describe, expect, it } from "vitest";
import {
  AMOUNT_REFUSED,
  DAY_OF_MONTH_REFUSED,
  DISTANCE_REFUSED,
  END_AFTER_START,
  END_NEEDS_START,
  INTERVAL_REFUSED,
  MONTHLY_TOLERANCE_REFUSED,
  NAME_NEEDED,
  TOLERANCE_REFUSED,
  WEEKDAY_NEEDED,
  draftOfPlan,
  draftOfPreset,
  emptyDraft,
  firstOccurrenceOf,
  goalUnitsOf,
  hasDistance,
  isAmountText,
  isCountText,
  sentNewPlan,
  sentPlan,
  shapesOf,
  withCategory,
  withWeekdayToggled,
  type PlanDraft,
} from "./plan-draft";
import {
  HOME_PRESETS,
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  readingGoalPlan,
} from "./plan-samples";

function homeDraft(changes: Partial<PlanDraft> = {}): PlanDraft {
  return { ...emptyDraft("home", PLANS_TODAY), name: "Vacuum", ...changes };
}

describe("the shapes a category offers", () => {
  it("schedules home and gym, adds a period goal to running, and only goals to reading and series", () => {
    expect(shapesOf("home")).toEqual(["weekdays", "interval", "monthly"]);
    expect(shapesOf("gym")).toEqual(["weekdays", "interval", "monthly"]);
    expect(shapesOf("running")).toEqual([
      "weekdays",
      "interval",
      "monthly",
      "goal",
    ]);
    expect(shapesOf("reading")).toEqual(["goal"]);
    expect(shapesOf("series")).toEqual(["goal"]);
  });

  it("counts a goal in the units of its category", () => {
    expect(goalUnitsOf("running")).toEqual(["runs", "kilometres"]);
    expect(goalUnitsOf("reading")).toEqual(["pages", "books"]);
    expect(goalUnitsOf("series")).toEqual(["episodes"]);
    expect(goalUnitsOf("home")).toEqual([]);
  });

  it("keeps the shape when the new category offers it, and takes its first one otherwise", () => {
    const interval = homeDraft({ kind: "interval" });

    expect(withCategory(interval, "gym").kind).toBe("interval");
    expect(withCategory(interval, "reading")).toMatchObject({
      category: "reading",
      kind: "goal",
      goalUnit: "pages",
    });
    expect(
      withCategory({ ...interval, linkId: 4, targetKm: "8" }, "running"),
    ).toMatchObject({ linkId: null, targetKm: "" });
  });
});

describe("a draft", () => {
  it("starts empty on the first shape of its category, from today", () => {
    expect(emptyDraft("home", PLANS_TODAY)).toMatchObject({
      category: "home",
      name: "",
      kind: "weekdays",
      weekdays: [],
      startsOn: PLANS_TODAY,
    });
    expect(emptyDraft("series", PLANS_TODAY)).toMatchObject({
      kind: "goal",
      goalUnit: "episodes",
    });
  });

  it("starts from a preset", () => {
    const [tidy, , , sheets] = HOME_PRESETS;
    if (tidy === undefined || sheets === undefined) {
      throw new Error("The presets are missing");
    }

    expect(draftOfPreset(tidy, PLANS_TODAY)).toMatchObject({
      name: "Tidy the room",
      kind: "interval",
      every: "10",
      unit: "days",
      toleranceDays: "3",
    });
    expect(draftOfPreset(sheets, PLANS_TODAY)).toMatchObject({
      name: "Change the sheets",
      kind: "monthly",
      dayOfMonth: "1",
      toleranceDays: "3",
    });
  });

  it("starts from a plan, with its link and its distance", () => {
    expect(draftOfPlan(gymPlan(), PLANS_TODAY)).toMatchObject({
      category: "gym",
      name: "Home routine",
      linkId: 4,
      kind: "weekdays",
      weekdays: [1, 3, 5],
      startTime: "18:30",
      endTime: "19:30",
    });
    expect(draftOfPlan(longRunPlan(), PLANS_TODAY).targetKm).toBe("8");
    expect(draftOfPlan(readingGoalPlan(), PLANS_TODAY)).toMatchObject({
      kind: "goal",
      period: "week",
      goalUnit: "pages",
      amount: "100",
    });
  });

  it("switches a weekday on and off, in the order of the week", () => {
    const friday = withWeekdayToggled(homeDraft(), 5);
    const mondayToo = withWeekdayToggled(friday, 1);

    expect(mondayToo.weekdays).toEqual([1, 5]);
    expect(withWeekdayToggled(mondayToo, 5).weekdays).toEqual([1]);
  });

  it("accepts only digits for a count, and one decimal for an amount", () => {
    expect(["", "7", "365", "1000", "1.5", "x"].map(isCountText)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(["", "8", "8.", "8,5", "8.55", "km"].map(isAmountText)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});

describe("what a draft sends", () => {
  it("sends weekdays with their times, or without any", () => {
    expect(
      sentPlan(
        homeDraft({ weekdays: [1, 3], startTime: "18:30", endTime: "19:30" }),
      ),
    ).toEqual({
      ok: true,
      plan: {
        category: "home",
        name: "Vacuum",
        link: null,
        rhythm: {
          kind: "weekdays",
          weekdays: [1, 3],
          startTime: "18:30",
          endTime: "19:30",
        },
        targetKm: null,
      },
    });
    expect(sentPlan(homeDraft({ weekdays: [6] }))).toMatchObject({
      plan: {
        rhythm: { weekdays: [6], startTime: null, endTime: null },
      },
    });
  });

  it("refuses a plan with no name, no weekday or times that do not follow", () => {
    expect(sentPlan(homeDraft({ name: "  ", weekdays: [1] }))).toEqual({
      ok: false,
      reason: NAME_NEEDED,
    });
    expect(sentPlan(homeDraft())).toEqual({
      ok: false,
      reason: WEEKDAY_NEEDED,
    });
    expect(sentPlan(homeDraft({ weekdays: [1], endTime: "19:00" }))).toEqual({
      ok: false,
      reason: END_NEEDS_START,
    });
    expect(
      sentPlan(
        homeDraft({ weekdays: [1], startTime: "19:00", endTime: "18:00" }),
      ),
    ).toEqual({ ok: false, reason: END_AFTER_START });
  });

  it("sends an interval, and refuses one too short or a tolerance of half the interval", () => {
    const interval = homeDraft({ kind: "interval" });

    expect(
      sentPlan({ ...interval, every: "10", toleranceDays: "3" }),
    ).toMatchObject({
      plan: {
        rhythm: {
          kind: "interval",
          every: 10,
          unit: "days",
          toleranceDays: 3,
        },
      },
    });
    expect(
      sentPlan({ ...interval, every: "2", unit: "weeks", toleranceDays: "6" }),
    ).toMatchObject({ ok: true });
    expect(sentPlan({ ...interval, every: "1" })).toEqual({
      ok: false,
      reason: INTERVAL_REFUSED,
    });
    expect(sentPlan({ ...interval, every: "" })).toEqual({
      ok: false,
      reason: INTERVAL_REFUSED,
    });
    expect(sentPlan({ ...interval, every: "10", toleranceDays: "5" })).toEqual({
      ok: false,
      reason: TOLERANCE_REFUSED,
    });
  });

  it("sends a day of the month, and refuses a day or a tolerance out of range", () => {
    const monthly = homeDraft({ kind: "monthly" });

    expect(
      sentPlan({ ...monthly, dayOfMonth: "31", toleranceDays: "2" }),
    ).toMatchObject({
      plan: { rhythm: { kind: "monthly", dayOfMonth: 31, toleranceDays: 2 } },
    });
    expect(sentPlan({ ...monthly, dayOfMonth: "32" })).toEqual({
      ok: false,
      reason: DAY_OF_MONTH_REFUSED,
    });
    expect(
      sentPlan({ ...monthly, dayOfMonth: "1", toleranceDays: "14" }),
    ).toEqual({ ok: false, reason: MONTHLY_TOLERANCE_REFUSED });
  });

  it("sends a period goal, with decimals only for kilometres", () => {
    const goal: PlanDraft = {
      ...emptyDraft("running", PLANS_TODAY),
      name: "Kilometres",
      kind: "goal",
      goalUnit: "kilometres",
      period: "month",
      amount: "42,5",
    };

    expect(sentPlan(goal)).toMatchObject({
      plan: {
        rhythm: {
          kind: "goal",
          period: "month",
          unit: "kilometres",
          amount: 42.5,
        },
        targetKm: null,
      },
    });
    expect(sentPlan({ ...goal, goalUnit: "runs" })).toEqual({
      ok: false,
      reason: AMOUNT_REFUSED,
    });
    expect(sentPlan({ ...goal, amount: "" })).toEqual({
      ok: false,
      reason: AMOUNT_REFUSED,
    });
  });

  it("sends the distance of a scheduled run and the link of the category", () => {
    const run: PlanDraft = {
      ...emptyDraft("running", PLANS_TODAY),
      name: "Long run",
      weekdays: [7],
      targetKm: "8",
    };

    expect(hasDistance(run)).toBe(true);
    expect(hasDistance({ ...run, kind: "goal" })).toBe(false);
    expect(sentPlan(run)).toMatchObject({ plan: { targetKm: 8 } });
    expect(sentPlan({ ...run, targetKm: "" })).toMatchObject({
      plan: { targetKm: null },
    });
    expect(sentPlan({ ...run, targetKm: "1001" })).toEqual({
      ok: false,
      reason: DISTANCE_REFUSED,
    });
    expect(
      sentPlan({
        ...emptyDraft("gym", PLANS_TODAY),
        name: "Home routine",
        weekdays: [1],
        linkId: 4,
      }),
    ).toMatchObject({ plan: { link: { kind: "routine", id: 4 } } });
    expect(sentPlan(homeDraft({ weekdays: [1], linkId: 4 }))).toMatchObject({
      plan: { link: null },
    });
  });

  it("sends a first day only for an interval that starts later", () => {
    const interval = homeDraft({ kind: "interval", every: "10" });

    expect(sentNewPlan(interval, PLANS_TODAY)).toMatchObject({
      plan: { startsOn: null },
    });
    expect(
      sentNewPlan({ ...interval, startsOn: "2026-11-21" }, PLANS_TODAY),
    ).toMatchObject({ plan: { startsOn: "2026-11-21" } });
    expect(
      sentNewPlan(
        homeDraft({ weekdays: [1], startsOn: "2026-11-21" }),
        PLANS_TODAY,
      ),
    ).toMatchObject({ plan: { startsOn: null } });
    expect(sentNewPlan(homeDraft(), PLANS_TODAY)).toEqual({
      ok: false,
      reason: WEEKDAY_NEEDED,
    });
  });
});

describe("the first occurrence of a draft", () => {
  it("is the next chosen weekday, today included", () => {
    expect(firstOccurrenceOf(homeDraft({ weekdays: [3] }), PLANS_TODAY)).toBe(
      PLANS_TODAY,
    );
    expect(
      firstOccurrenceOf(homeDraft({ weekdays: [1, 7] }), PLANS_TODAY),
    ).toBe("2026-11-22");
  });

  it("is today or the chosen first day for an interval", () => {
    const interval = homeDraft({ kind: "interval" });

    expect(firstOccurrenceOf(interval, PLANS_TODAY)).toBe(PLANS_TODAY);
    expect(
      firstOccurrenceOf({ ...interval, startsOn: "2026-11-21" }, PLANS_TODAY),
    ).toBe("2026-11-21");
  });

  it("is this month's day when it is still to come, the next month's otherwise, and the last day of a shorter month", () => {
    const monthly = homeDraft({ kind: "monthly", toleranceDays: "0" });

    expect(
      firstOccurrenceOf({ ...monthly, dayOfMonth: "25" }, PLANS_TODAY),
    ).toBe("2026-11-25");
    expect(
      firstOccurrenceOf({ ...monthly, dayOfMonth: "5" }, PLANS_TODAY),
    ).toBe("2026-12-05");
    expect(
      firstOccurrenceOf({ ...monthly, dayOfMonth: "31" }, PLANS_TODAY),
    ).toBe("2026-11-30");
  });

  it("is unknown for a period goal and for a draft that cannot be sent", () => {
    expect(
      firstOccurrenceOf(
        { ...emptyDraft("reading", PLANS_TODAY), amount: "100" },
        PLANS_TODAY,
      ),
    ).toBeNull();
    expect(firstOccurrenceOf(homeDraft(), PLANS_TODAY)).toBeNull();
  });
});
