import { describe, expect, it } from "vitest";
import {
  AMOUNT_REFUSED,
  DISTANCE_REFUSED,
  END_AFTER_START,
  END_DATE_PASSED,
  END_NEEDS_START,
  NAME_NEEDED,
  PREVIEW_NAME,
  ROUTINE_KINDS,
  WEEKDAY_NEEDED,
  reasonShown,
  removesLastWeekday,
  draftOfPlan,
  draftOfPreset,
  emptyDraft,
  fixedWeekChoices,
  hasDistance,
  isAmountText,
  isCountText,
  isEveryDay,
  mostTimesOf,
  periodWeekChoices,
  previewInputOf,
  rhythmOf,
  sentNewPlan,
  sentPlan,
  timesRefused,
  unitsOf,
  withCategory,
  withEveryDay,
  withWeekdayToggled,
  type PlanDraft,
} from "./plan-draft";
import {
  HOME_PRESETS,
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  onWeekdays,
  plan,
  readingGoalPlan,
  sheetsPlan,
  stretchingPlan,
} from "./plan-samples";

const EVERY_WEEKDAY = [1, 2, 3, 4, 5, 6, 7];

function homeDraft(changes: Partial<PlanDraft> = {}): PlanDraft {
  return { ...emptyDraft("home"), name: "Vacuum", ...changes };
}

function countedDraft(changes: Partial<PlanDraft> = {}): PlanDraft {
  return {
    ...emptyDraft("other"),
    name: "Stretching",
    kind: "frequency",
    ...changes,
  };
}

describe("what a routine can be", () => {
  it("is on fixed days or a number of times", () => {
    expect(ROUTINE_KINDS).toEqual(["weekdays", "frequency"]);
  });

  it("counts every category in times, and adds the units of running, reading and series", () => {
    expect(unitsOf("home")).toEqual(["times"]);
    expect(unitsOf("gym")).toEqual(["times"]);
    expect(unitsOf("other")).toEqual(["times"]);
    expect(unitsOf("running")).toEqual(["times", "kilometres"]);
    expect(unitsOf("reading")).toEqual(["times", "pages", "books"]);
    expect(unitsOf("series")).toEqual(["times", "episodes"]);
  });

  it("repeats fixed days every 1 to 12 weeks, and counts a frequency over 1 to 4 weeks", () => {
    expect(fixedWeekChoices()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(periodWeekChoices()).toEqual([1, 2, 3, 4]);
  });

  it("keeps its kind and its unit in another category when that one counts in it, and goes back to times otherwise", () => {
    const pages = countedDraft({ category: "reading", goalUnit: "pages" });

    expect(withCategory(homeDraft({ weekdays: [1] }), "gym")).toMatchObject({
      category: "gym",
      kind: "weekdays",
      weekdays: [1],
    });
    expect(withCategory(pages, "series")).toMatchObject({
      category: "series",
      kind: "frequency",
      goalUnit: "times",
    });
    expect(withCategory(pages, "reading").goalUnit).toBe("pages");
    expect(withCategory(countedDraft(), "other").goalUnit).toBe("times");
  });

  it("drops the link and the distance when the category changes", () => {
    expect(
      withCategory(homeDraft({ linkId: 4, targetKm: "8" }), "running"),
    ).toMatchObject({ linkId: null, targetKm: "" });
  });
});

describe("a draft", () => {
  it("starts empty, on fixed days with no day chosen, three times a week once counted", () => {
    expect(emptyDraft("home")).toEqual({
      category: "home",
      name: "",
      linkId: null,
      kind: "weekdays",
      weekdays: [],
      fixedEveryWeeks: 1,
      startTime: "",
      endTime: "",
      endsOn: "",
      period: "week",
      periodWeeks: 1,
      goalUnit: "times",
      amount: "3",
      targetKm: "",
    });
    expect(emptyDraft("series")).toMatchObject({
      category: "series",
      kind: "weekdays",
      goalUnit: "times",
    });
  });

  it("starts with the weekday it is given", () => {
    expect(emptyDraft("other", 4).weekdays).toEqual([4]);
    expect(emptyDraft("other", null).weekdays).toEqual([]);
  });

  it("starts from a preset", () => {
    const [tidy, vacuum, , sheets] = HOME_PRESETS;
    if (tidy === undefined || vacuum === undefined || sheets === undefined) {
      throw new Error("The presets are missing");
    }

    expect(draftOfPreset(tidy)).toMatchObject({
      category: "home",
      name: "Tidy the room",
      kind: "frequency",
      period: "week",
      periodWeeks: 1,
      goalUnit: "times",
      amount: "1",
    });
    expect(draftOfPreset(vacuum)).toMatchObject({
      name: "Vacuum",
      kind: "frequency",
      period: "week",
      periodWeeks: 2,
      amount: "1",
    });
    expect(draftOfPreset(sheets)).toMatchObject({
      name: "Change the sheets",
      kind: "frequency",
      period: "month",
      amount: "1",
    });
  });

  it("starts from a routine on fixed days, with its link, its distance, its weeks and its last day", () => {
    expect(draftOfPlan(gymPlan())).toMatchObject({
      category: "gym",
      name: "Home routine",
      linkId: 4,
      kind: "weekdays",
      weekdays: [1, 3, 5],
      fixedEveryWeeks: 1,
      startTime: "18:30",
      endTime: "19:30",
      endsOn: "",
    });
    expect(draftOfPlan(longRunPlan()).targetKm).toBe("8");
    expect(
      draftOfPlan(
        plan({
          rhythm: onWeekdays([2, 5], {
            everyWeeks: 2,
            startTime: "19:00",
            endsOn: "2027-01-31",
          }),
        }),
      ),
    ).toMatchObject({
      weekdays: [2, 5],
      fixedEveryWeeks: 2,
      startTime: "19:00",
      endTime: "",
      endsOn: "2027-01-31",
    });
  });

  it("starts from a routine counted over a period", () => {
    expect(draftOfPlan(readingGoalPlan())).toMatchObject({
      kind: "frequency",
      period: "week",
      periodWeeks: 1,
      goalUnit: "pages",
      amount: "100",
    });
    expect(draftOfPlan(sheetsPlan())).toMatchObject({
      kind: "frequency",
      period: "week",
      periodWeeks: 2,
      goalUnit: "times",
      amount: "1",
    });
    expect(draftOfPlan(stretchingPlan())).toMatchObject({
      category: "other",
      name: "Stretching",
      kind: "frequency",
      amount: "3",
    });
  });

  it("switches a weekday on and off, in the order of the week", () => {
    const friday = withWeekdayToggled(homeDraft(), 5);
    const mondayToo = withWeekdayToggled(friday, 1);

    expect(mondayToo.weekdays).toEqual([1, 5]);
    expect(withWeekdayToggled(mondayToo, 5).weekdays).toEqual([1]);
  });

  it("chooses every day at once, then no day", () => {
    const everyDay = withEveryDay(homeDraft({ weekdays: [3] }));

    expect(everyDay.weekdays).toEqual(EVERY_WEEKDAY);
    expect(isEveryDay(everyDay)).toBe(true);
    expect(isEveryDay(homeDraft({ weekdays: [1, 2, 3, 4, 5, 6] }))).toBe(false);
    expect(withEveryDay(everyDay).weekdays).toEqual([]);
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

describe("the rhythm of a draft on fixed days", () => {
  it("holds its days, every week, with no time and no last day unless given", () => {
    expect(rhythmOf(homeDraft({ weekdays: [6] }), PLANS_TODAY)).toEqual({
      ok: true,
      rhythm: {
        kind: "weekdays",
        weekdays: [6],
        everyWeeks: 1,
        startTime: null,
        endTime: null,
        endsOn: null,
      },
    });
  });

  it("holds its times, the weeks it repeats on and its last day", () => {
    expect(
      rhythmOf(
        homeDraft({
          weekdays: [2, 5],
          fixedEveryWeeks: 2,
          startTime: "19:00",
          endTime: "20:00",
          endsOn: "2027-01-31",
        }),
        PLANS_TODAY,
      ),
    ).toEqual({
      ok: true,
      rhythm: {
        kind: "weekdays",
        weekdays: [2, 5],
        everyWeeks: 2,
        startTime: "19:00",
        endTime: "20:00",
        endsOn: "2027-01-31",
      },
    });
    expect(
      rhythmOf(homeDraft({ weekdays: EVERY_WEEKDAY }), PLANS_TODAY),
    ).toMatchObject({ rhythm: { weekdays: EVERY_WEEKDAY } });
  });

  it("is refused with no day, or with times that do not follow", () => {
    expect(rhythmOf(homeDraft(), PLANS_TODAY)).toEqual({
      ok: false,
      reason: WEEKDAY_NEEDED,
    });
    expect(
      rhythmOf(homeDraft({ weekdays: [1], endTime: "19:00" }), PLANS_TODAY),
    ).toEqual({ ok: false, reason: END_NEEDS_START });
    expect(
      rhythmOf(
        homeDraft({ weekdays: [1], startTime: "19:00", endTime: "18:00" }),
        PLANS_TODAY,
      ),
    ).toEqual({ ok: false, reason: END_AFTER_START });
    expect(
      rhythmOf(
        homeDraft({ weekdays: [1], startTime: "19:00", endTime: "19:00" }),
        PLANS_TODAY,
      ),
    ).toEqual({ ok: false, reason: END_AFTER_START });
  });

  it("is refused with a last day that is passed, and takes today as its last day", () => {
    expect(
      rhythmOf(homeDraft({ weekdays: [1], endsOn: "2026-11-17" }), PLANS_TODAY),
    ).toEqual({ ok: false, reason: END_DATE_PASSED });
    expect(
      rhythmOf(homeDraft({ weekdays: [1], endsOn: PLANS_TODAY }), PLANS_TODAY),
    ).toMatchObject({ ok: true, rhythm: { endsOn: PLANS_TODAY } });
  });
});

describe("when a draft asks for a day", () => {
  it("sees the last chosen day removed, and only that", () => {
    const monday = homeDraft({ weekdays: [1] });
    const none = homeDraft({ weekdays: [] });

    expect(removesLastWeekday(monday, none)).toBe(true);
    expect(removesLastWeekday(none, none)).toBe(false);
    expect(removesLastWeekday(none, monday)).toBe(false);
    expect(removesLastWeekday(homeDraft({ weekdays: [1, 3] }), monday)).toBe(
      false,
    );
  });

  it("keeps the missing day quiet until it was asked for, and every other reason always", () => {
    expect(reasonShown(WEEKDAY_NEEDED, false)).toBe("");
    expect(reasonShown(WEEKDAY_NEEDED, true)).toBe(WEEKDAY_NEEDED);
    expect(reasonShown(END_NEEDS_START, false)).toBe(END_NEEDS_START);
  });
});

describe("the rhythm of a draft counted over a period", () => {
  it("is three times a week at first", () => {
    expect(rhythmOf(countedDraft(), PLANS_TODAY)).toEqual({
      ok: true,
      rhythm: {
        kind: "frequency",
        period: "week",
        everyWeeks: 1,
        unit: "times",
        amount: 3,
      },
    });
  });

  it("is counted over several weeks, or over a month whatever the weeks chosen before", () => {
    expect(
      rhythmOf(countedDraft({ periodWeeks: 2, amount: "1" }), PLANS_TODAY),
    ).toMatchObject({
      rhythm: { period: "week", everyWeeks: 2, amount: 1 },
    });
    expect(
      rhythmOf(
        countedDraft({ period: "month", periodWeeks: 3, amount: "1" }),
        PLANS_TODAY,
      ),
    ).toMatchObject({
      rhythm: { period: "month", everyWeeks: 1, amount: 1 },
    });
  });

  it("allows one time a day at most: 7 in a week, 14 in two weeks, 28 in four weeks or in a month", () => {
    expect(mostTimesOf(countedDraft())).toBe(7);
    expect(mostTimesOf(countedDraft({ periodWeeks: 2 }))).toBe(14);
    expect(mostTimesOf(countedDraft({ periodWeeks: 4 }))).toBe(28);
    expect(mostTimesOf(countedDraft({ period: "month", periodWeeks: 2 }))).toBe(
      28,
    );
    expect(timesRefused(7)).toBe("Give a number of times from 1 to 7.");
  });

  it("refuses a number of times that is empty, zero, not whole or above what the period allows", () => {
    for (const amount of ["", "0", "8", "1.5"]) {
      expect(rhythmOf(countedDraft({ amount }), PLANS_TODAY)).toEqual({
        ok: false,
        reason: timesRefused(7),
      });
    }
    expect(rhythmOf(countedDraft({ amount: "7" }), PLANS_TODAY)).toMatchObject({
      ok: true,
    });
    expect(
      rhythmOf(countedDraft({ periodWeeks: 2, amount: "14" }), PLANS_TODAY),
    ).toMatchObject({ ok: true });
    expect(
      rhythmOf(countedDraft({ periodWeeks: 2, amount: "15" }), PLANS_TODAY),
    ).toEqual({ ok: false, reason: timesRefused(14) });
    expect(
      rhythmOf(countedDraft({ period: "month", amount: "29" }), PLANS_TODAY),
    ).toEqual({ ok: false, reason: timesRefused(28) });
  });

  it("takes an amount of pages, books, episodes or kilometres, with decimals only for kilometres", () => {
    const pages = countedDraft({
      category: "reading",
      goalUnit: "pages",
      amount: "70",
    });
    const kilometres = countedDraft({
      category: "running",
      goalUnit: "kilometres",
      period: "month",
      amount: "42,5",
    });

    expect(rhythmOf(pages, PLANS_TODAY)).toMatchObject({
      rhythm: { kind: "frequency", period: "week", unit: "pages", amount: 70 },
    });
    expect(rhythmOf(kilometres, PLANS_TODAY)).toMatchObject({
      rhythm: { period: "month", unit: "kilometres", amount: 42.5 },
    });
    for (const amount of ["", "0", "1.5", "10001"]) {
      expect(rhythmOf({ ...pages, amount }, PLANS_TODAY)).toEqual({
        ok: false,
        reason: AMOUNT_REFUSED,
      });
    }
    expect(rhythmOf({ ...kilometres, amount: "0" }, PLANS_TODAY)).toEqual({
      ok: false,
      reason: AMOUNT_REFUSED,
    });
  });
});

describe("what a draft sends", () => {
  it("sends fixed days with their times, under its name without the spaces around", () => {
    expect(
      sentPlan(
        homeDraft({
          name: "  Vacuum ",
          weekdays: [1, 3],
          startTime: "18:30",
          endTime: "19:30",
        }),
        PLANS_TODAY,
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
          everyWeeks: 1,
          startTime: "18:30",
          endTime: "19:30",
          endsOn: null,
        },
        targetKm: null,
      },
    });
  });

  it("sends a number of times over a period", () => {
    expect(sentPlan(countedDraft(), PLANS_TODAY)).toEqual({
      ok: true,
      plan: {
        category: "other",
        name: "Stretching",
        link: null,
        rhythm: {
          kind: "frequency",
          period: "week",
          everyWeeks: 1,
          unit: "times",
          amount: 3,
        },
        targetKm: null,
      },
    });
  });

  it("refuses a routine with no name before anything else, then what its rhythm refuses", () => {
    expect(sentPlan(homeDraft({ name: "  " }), PLANS_TODAY)).toEqual({
      ok: false,
      reason: NAME_NEEDED,
    });
    expect(sentPlan(homeDraft(), PLANS_TODAY)).toEqual({
      ok: false,
      reason: WEEKDAY_NEEDED,
    });
    expect(
      sentPlan(homeDraft({ weekdays: [1], endsOn: "2026-11-01" }), PLANS_TODAY),
    ).toEqual({ ok: false, reason: END_DATE_PASSED });
    expect(sentPlan(countedDraft({ amount: "9" }), PLANS_TODAY)).toEqual({
      ok: false,
      reason: timesRefused(7),
    });
  });

  it("sends the distance of a run on fixed days or counted in times, and none for kilometres", () => {
    const run: PlanDraft = {
      ...emptyDraft("running"),
      name: "Long run",
      weekdays: [7],
      targetKm: "8",
    };
    const kilometres: PlanDraft = {
      ...run,
      kind: "frequency",
      goalUnit: "kilometres",
      amount: "20",
    };

    expect(hasDistance(run)).toBe(true);
    expect(hasDistance({ ...run, kind: "frequency" })).toBe(true);
    expect(hasDistance(kilometres)).toBe(false);
    expect(hasDistance(homeDraft({ weekdays: [7] }))).toBe(false);
    expect(sentPlan(run, PLANS_TODAY)).toMatchObject({ plan: { targetKm: 8 } });
    expect(sentPlan({ ...run, kind: "frequency" }, PLANS_TODAY)).toMatchObject({
      plan: { targetKm: 8 },
    });
    expect(sentPlan(kilometres, PLANS_TODAY)).toMatchObject({
      plan: { targetKm: null },
    });
    expect(sentPlan({ ...run, targetKm: "" }, PLANS_TODAY)).toMatchObject({
      plan: { targetKm: null },
    });
    expect(sentPlan({ ...run, targetKm: "1001" }, PLANS_TODAY)).toEqual({
      ok: false,
      reason: DISTANCE_REFUSED,
    });
    expect(sentPlan({ ...run, targetKm: "0" }, PLANS_TODAY)).toEqual({
      ok: false,
      reason: DISTANCE_REFUSED,
    });
  });

  it("sends the link of the category, and none for a category that has no link", () => {
    const linked = (category: PlanDraft["category"]): PlanDraft => ({
      ...emptyDraft(category),
      name: "Linked",
      weekdays: [1],
      linkId: 4,
    });

    expect(sentPlan(linked("gym"), PLANS_TODAY)).toMatchObject({
      plan: { link: { kind: "routine", id: 4 } },
    });
    expect(sentPlan(linked("reading"), PLANS_TODAY)).toMatchObject({
      plan: { link: { kind: "book", id: 4 } },
    });
    expect(sentPlan(linked("series"), PLANS_TODAY)).toMatchObject({
      plan: { link: { kind: "series", id: 4 } },
    });
    expect(sentPlan(linked("home"), PLANS_TODAY)).toMatchObject({
      plan: { link: null },
    });
    expect(sentPlan(linked("other"), PLANS_TODAY)).toMatchObject({
      plan: { link: null },
    });
    expect(
      sentPlan({ ...linked("gym"), linkId: null }, PLANS_TODAY),
    ).toMatchObject({ plan: { link: null } });
  });

  it("never sends a first day for a new routine", () => {
    expect(
      sentNewPlan(homeDraft({ weekdays: [1] }), PLANS_TODAY),
    ).toMatchObject({
      ok: true,
      plan: { name: "Vacuum", rhythm: { kind: "weekdays" }, startsOn: null },
    });
    expect(sentNewPlan(countedDraft(), PLANS_TODAY)).toMatchObject({
      ok: true,
      plan: { rhythm: { kind: "frequency" }, startsOn: null },
    });
    expect(sentNewPlan(homeDraft(), PLANS_TODAY)).toEqual({
      ok: false,
      reason: WEEKDAY_NEEDED,
    });
  });
});

describe("the preview a draft asks for", () => {
  it("is asked under a fixed name, even while the routine has none, for a new routine", () => {
    expect(
      previewInputOf(
        homeDraft({ name: "", weekdays: [2, 5], startTime: "19:00" }),
        PLANS_TODAY,
        null,
      ),
    ).toEqual({
      category: "home",
      name: PREVIEW_NAME,
      link: null,
      rhythm: {
        kind: "weekdays",
        weekdays: [2, 5],
        everyWeeks: 1,
        startTime: "19:00",
        endTime: null,
        endsOn: null,
      },
      targetKm: null,
      planId: null,
    });
    expect(PREVIEW_NAME).toBe("Routine");
  });

  it("names the routine being edited, and never carries a link", () => {
    expect(
      previewInputOf(draftOfPlan(gymPlan()), PLANS_TODAY, 3),
    ).toMatchObject({
      category: "gym",
      name: PREVIEW_NAME,
      link: null,
      rhythm: { kind: "weekdays", weekdays: [1, 3, 5] },
      planId: 3,
    });
    expect(previewInputOf(countedDraft(), PLANS_TODAY, 7)).toMatchObject({
      rhythm: { kind: "frequency", unit: "times", amount: 3 },
      planId: 7,
    });
  });

  it("is not asked while the rhythm or the distance is refused", () => {
    expect(previewInputOf(homeDraft(), PLANS_TODAY, null)).toBeNull();
    expect(
      previewInputOf(countedDraft({ amount: "" }), PLANS_TODAY, null),
    ).toBeNull();
    expect(
      previewInputOf(
        {
          ...emptyDraft("running"),
          name: "Long run",
          weekdays: [7],
          targetKm: "1001",
        },
        PLANS_TODAY,
        null,
      ),
    ).toBeNull();
  });
});
