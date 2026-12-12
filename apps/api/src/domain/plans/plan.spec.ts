import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  ONCE_A_MONTH,
  ONCE_A_WEEK,
  ONCE_EVERY_TWO_WEEKS,
  TUESDAY_EVENING,
  day,
  onWeekdays,
  samplePlan,
  timesA,
} from "../../../test/plan-samples.js";
import { formatIssuePath } from "../validation/issue.js";
import {
  type PlanDraft,
  createPlanDetails,
  hasEnded,
  lastActiveDay,
  statusOf,
} from "./plan.js";
import { PLAN_PRESETS } from "./plan-presets.js";
import {
  PLAN_CATEGORIES,
  type PlanCategory,
  type RhythmDraft,
  createRhythm,
  sameEndDate,
  sameOccurrenceDates,
} from "./plan-rhythm.js";

type FixedDaysDraft = Extract<RhythmDraft, { kind: "weekdays" }>;

function fixedDays(
  weekdays: readonly number[],
  changes: Partial<FixedDaysDraft> = {},
): RhythmDraft {
  return {
    kind: "weekdays",
    weekdays,
    everyWeeks: 1,
    startTime: null,
    endTime: null,
    endsOn: null,
    ...changes,
  };
}

function frequency(
  unit: string,
  amount: number,
  period = "week",
  everyWeeks = 1,
): RhythmDraft {
  return { kind: "frequency", period, everyWeeks, unit, amount };
}

const ONCE_EVERY_TWO_WEEKS_DRAFT = frequency("times", 1, "week", 2);

function draft(changes: Partial<PlanDraft> = {}): PlanDraft {
  return {
    category: "home",
    name: "Vacuum",
    link: null,
    rhythm: ONCE_EVERY_TWO_WEEKS_DRAFT,
    targetKm: null,
    ...changes,
  };
}

function refusedPaths(changes: Partial<PlanDraft>): readonly string[] {
  const result = createPlanDetails(draft(changes));
  return result.ok
    ? []
    : result.issues.map((issue) => formatIssuePath(issue.path));
}

describe("createPlanDetails", () => {
  it("keeps a valid plan, its name trimmed", () => {
    const result = createPlanDetails(draft({ name: "  Vacuum " }));
    expect(result.ok && result.value).toEqual({
      category: "home",
      name: "Vacuum",
      link: null,
      rhythm: ONCE_EVERY_TWO_WEEKS,
      targetKm: null,
    });
  });

  it("refuses an empty or long name and an unknown category", () => {
    expect(refusedPaths({ name: " " })).toEqual(["name"]);
    expect(refusedPaths({ name: "x".repeat(61) })).toEqual(["name"]);
    expect(refusedPaths({ category: "garden" })).toEqual(["category"]);
  });

  it("links a gym plan to a routine, a series plan to a series and a reading plan to a book only", () => {
    const tuesdayEvening = fixedDays([2], {
      startTime: "19:00",
      endTime: "20:00",
    });
    const gym = createPlanDetails(
      draft({
        category: "gym",
        rhythm: tuesdayEvening,
        link: { kind: "routine", id: 4 },
      }),
    );
    expect(gym.ok && gym.value.link).toEqual({ kind: "routine", id: 4 });
    expect(
      refusedPaths({
        category: "gym",
        rhythm: tuesdayEvening,
        link: { kind: "book", id: 4 },
      }),
    ).toEqual(["link.kind"]);
    expect(refusedPaths({ link: { kind: "routine", id: 4 } })).toEqual([
      "link.kind",
    ]);
    expect(
      refusedPaths({
        category: "series",
        rhythm: frequency("episodes", 5),
        link: { kind: "series", id: 0 },
      }),
    ).toEqual(["link.id"]);
  });

  it("gives a distance to a running plan on fixed days or counted in times only", () => {
    const saturday = fixedDays([6]);
    const onSaturday = createPlanDetails(
      draft({ category: "running", rhythm: saturday, targetKm: 8 }),
    );
    expect(onSaturday.ok && onSaturday.value.targetKm).toBe(8);
    const threeTimes = createPlanDetails(
      draft({
        category: "running",
        rhythm: frequency("times", 3),
        targetKm: 5.5,
      }),
    );
    expect(threeTimes.ok && threeTimes.value.targetKm).toBe(5.5);
    expect(refusedPaths({ targetKm: 8 })).toEqual(["targetKm"]);
    expect(
      refusedPaths({ category: "running", rhythm: saturday, targetKm: 8.25 }),
    ).toEqual(["targetKm"]);
    expect(
      refusedPaths({ category: "running", rhythm: saturday, targetKm: 0 }),
    ).toEqual(["targetKm"]);
    expect(
      refusedPaths({
        category: "running",
        rhythm: frequency("kilometres", 20),
        targetKm: 8,
      }),
    ).toEqual(["targetKm"]);
  });

  it("takes another routine confirmed by hand, with no link and counted in times only", () => {
    const onTuesday = createPlanDetails(
      draft({ category: "other", name: "Call home", rhythm: fixedDays([2]) }),
    );
    expect(onTuesday.ok && onTuesday.value).toEqual({
      category: "other",
      name: "Call home",
      link: null,
      rhythm: onWeekdays([2]),
      targetKm: null,
    });
    const onceAWeek = createPlanDetails(
      draft({ category: "other", rhythm: frequency("times", 1) }),
    );
    expect(onceAWeek.ok && onceAWeek.value.rhythm).toEqual(ONCE_A_WEEK);
    expect(
      refusedPaths({ category: "other", link: { kind: "routine", id: 4 } }),
    ).toEqual(["link.kind"]);
    expect(
      refusedPaths({ category: "other", rhythm: frequency("pages", 10) }),
    ).toEqual(["rhythm.unit"]);
    expect(
      refusedPaths({
        category: "other",
        rhythm: fixedDays([2]),
        targetKm: 5,
      }),
    ).toEqual(["targetKm"]);
  });

  it("reports the faults of the rhythm with those of the plan", () => {
    expect(refusedPaths({ name: " ", rhythm: fixedDays([]) })).toEqual([
      "name",
      "rhythm.weekdays",
    ]);
  });
});

function rhythmPaths(
  rhythm: RhythmDraft,
  category: PlanCategory = "home",
): readonly string[] {
  const result = createRhythm(rhythm, category);
  return result.ok
    ? []
    : result.issues.map((issue) => formatIssuePath(issue.path));
}

describe("createRhythm on fixed days", () => {
  it("orders the weekdays, drops doubles and reads the time window and the end date", () => {
    const result = createRhythm(
      fixedDays([4, 2, 4], {
        everyWeeks: 2,
        startTime: "19:00",
        endTime: "20:00",
        endsOn: "2027-03-31",
      }),
      "gym",
    );
    expect(result.ok && result.value).toEqual({
      kind: "weekdays",
      weekdays: [2, 4],
      everyWeeks: 2,
      startMinute: 1140,
      endMinute: 1200,
      endsOn: day("2027-03-31"),
    });
  });

  it("needs neither a time window nor an end date", () => {
    const result = createRhythm(fixedDays([7, 1]), "home");
    expect(result.ok && result.value).toEqual(onWeekdays([1, 7]));
  });

  it("refuses no weekday, a weekday outside 1 to 7 and a window that does not run forward", () => {
    expect(rhythmPaths(fixedDays([]))).toEqual(["rhythm.weekdays"]);
    expect(rhythmPaths(fixedDays([0]))).toEqual(["rhythm.weekdays"]);
    expect(rhythmPaths(fixedDays([8]))).toEqual(["rhythm.weekdays"]);
    expect(rhythmPaths(fixedDays([2.5]))).toEqual(["rhythm.weekdays"]);
    expect(
      rhythmPaths(fixedDays([2], { startTime: "20:00", endTime: "19:00" })),
    ).toEqual(["rhythm.endTime"]);
    expect(
      rhythmPaths(fixedDays([2], { startTime: "19:00", endTime: "19:00" })),
    ).toEqual(["rhythm.endTime"]);
    expect(rhythmPaths(fixedDays([2], { endTime: "19:00" }))).toEqual([
      "rhythm.endTime",
    ]);
    expect(rhythmPaths(fixedDays([2], { startTime: "25:00" }))).toEqual([
      "rhythm.startTime",
    ]);
  });

  it("comes back every 1 to 12 weeks", () => {
    const every = (everyWeeks: number) => fixedDays([2], { everyWeeks });
    expect(rhythmPaths(every(1))).toEqual([]);
    expect(rhythmPaths(every(12))).toEqual([]);
    expect(rhythmPaths(every(0))).toEqual(["rhythm.everyWeeks"]);
    expect(rhythmPaths(every(13))).toEqual(["rhythm.everyWeeks"]);
    expect(rhythmPaths(every(1.5))).toEqual(["rhythm.everyWeeks"]);
  });

  it("refuses an end date that is not a date of the calendar", () => {
    expect(rhythmPaths(fixedDays([2], { endsOn: "2028-02-29" }))).toEqual([]);
    expect(rhythmPaths(fixedDays([2], { endsOn: "2027-02-29" }))).toEqual([
      "rhythm.endsOn",
    ]);
    expect(rhythmPaths(fixedDays([2], { endsOn: "next spring" }))).toEqual([
      "rhythm.endsOn",
    ]);
  });
});

describe("createRhythm for a frequency", () => {
  it("keeps the period, the weeks, the unit and the amount", () => {
    const result = createRhythm(frequency("times", 3, "week", 2), "gym");
    expect(result.ok && result.value).toEqual(timesA(3, "week", 2));
    const pages = createRhythm(frequency("pages", 100), "reading");
    expect(pages.ok && pages.value).toEqual(HUNDRED_PAGES_A_WEEK);
    const monthly = createRhythm(frequency("times", 1, "month"), "home");
    expect(monthly.ok && monthly.value).toEqual(ONCE_A_MONTH);
  });

  it("counts over a week, every 1 to 4 weeks, or over a month", () => {
    expect(rhythmPaths(frequency("times", 1, "week", 1))).toEqual([]);
    expect(rhythmPaths(frequency("times", 1, "week", 4))).toEqual([]);
    expect(rhythmPaths(frequency("times", 1, "week", 0))).toEqual([
      "rhythm.everyWeeks",
    ]);
    expect(rhythmPaths(frequency("times", 1, "week", 5))).toEqual([
      "rhythm.everyWeeks",
    ]);
    expect(rhythmPaths(frequency("times", 1, "week", 1.5))).toEqual([
      "rhythm.everyWeeks",
    ]);
    expect(rhythmPaths(frequency("times", 1, "month", 1))).toEqual([]);
    expect(rhythmPaths(frequency("times", 1, "month", 2))).toEqual([
      "rhythm.everyWeeks",
    ]);
    expect(rhythmPaths(frequency("times", 1, "year"))).toEqual([
      "rhythm.period",
    ]);
  });

  it("gives each category the units of its own, times for all of them", () => {
    const refusedUnits = (category: PlanCategory) =>
      ["times", "pages", "episodes", "books", "kilometres", "runs"].filter(
        (unit) => rhythmPaths(frequency(unit, 1), category).length > 0,
      );
    expect(refusedUnits("home")).toEqual([
      "pages",
      "episodes",
      "books",
      "kilometres",
      "runs",
    ]);
    expect(refusedUnits("gym")).toEqual([
      "pages",
      "episodes",
      "books",
      "kilometres",
      "runs",
    ]);
    expect(refusedUnits("other")).toEqual([
      "pages",
      "episodes",
      "books",
      "kilometres",
      "runs",
    ]);
    expect(refusedUnits("running")).toEqual([
      "pages",
      "episodes",
      "books",
      "runs",
    ]);
    expect(refusedUnits("reading")).toEqual(["episodes", "kilometres", "runs"]);
    expect(refusedUnits("series")).toEqual([
      "pages",
      "books",
      "kilometres",
      "runs",
    ]);
    expect(rhythmPaths(frequency("pages", 100), "series")).toEqual([
      "rhythm.unit",
    ]);
  });

  it("refuses the unit runs for every category", () => {
    for (const category of PLAN_CATEGORIES) {
      expect(rhythmPaths(frequency("runs", 3), category)).toEqual([
        "rhythm.unit",
      ]);
    }
  });

  it("takes a whole number of times, 7 at most per week of the period", () => {
    expect(rhythmPaths(frequency("times", 7))).toEqual([]);
    expect(rhythmPaths(frequency("times", 8))).toEqual(["rhythm.amount"]);
    expect(rhythmPaths(frequency("times", 14, "week", 2))).toEqual([]);
    expect(rhythmPaths(frequency("times", 15, "week", 2))).toEqual([
      "rhythm.amount",
    ]);
    expect(rhythmPaths(frequency("times", 28, "week", 4))).toEqual([]);
    expect(rhythmPaths(frequency("times", 29, "week", 4))).toEqual([
      "rhythm.amount",
    ]);
    expect(rhythmPaths(frequency("times", 0))).toEqual(["rhythm.amount"]);
    expect(rhythmPaths(frequency("times", 1.5))).toEqual(["rhythm.amount"]);
  });

  it("counts a month as 4 weeks: 28 times at most", () => {
    expect(rhythmPaths(frequency("times", 28, "month"))).toEqual([]);
    expect(rhythmPaths(frequency("times", 29, "month"))).toEqual([
      "rhythm.amount",
    ]);
  });

  it("takes kilometres with one decimal at most and the other units whole, up to 10 000", () => {
    const kilometres = (amount: number) =>
      rhythmPaths(frequency("kilometres", amount), "running");
    const pages = (amount: number) =>
      rhythmPaths(frequency("pages", amount), "reading");
    expect(kilometres(20.5)).toEqual([]);
    expect(kilometres(0.1)).toEqual([]);
    expect(kilometres(10_000)).toEqual([]);
    expect(kilometres(20.55)).toEqual(["rhythm.amount"]);
    expect(kilometres(0)).toEqual(["rhythm.amount"]);
    expect(kilometres(10_000.1)).toEqual(["rhythm.amount"]);
    expect(pages(100)).toEqual([]);
    expect(pages(10_000)).toEqual([]);
    expect(pages(10_001)).toEqual(["rhythm.amount"]);
    expect(pages(0)).toEqual(["rhythm.amount"]);
    expect(pages(2.5)).toEqual(["rhythm.amount"]);
    expect(rhythmPaths(frequency("books", 2, "month"), "reading")).toEqual([]);
    expect(rhythmPaths(frequency("episodes", 5), "series")).toEqual([]);
  });
});

describe("sameOccurrenceDates", () => {
  it("ignores the time window and the end date of fixed days", () => {
    expect(
      sameOccurrenceDates(TUESDAY_EVENING, {
        ...TUESDAY_EVENING,
        startMinute: 1080,
      }),
    ).toBe(true);
    expect(
      sameOccurrenceDates(TUESDAY_EVENING, {
        ...TUESDAY_EVENING,
        startMinute: null,
        endMinute: null,
      }),
    ).toBe(true);
    expect(
      sameOccurrenceDates(TUESDAY_EVENING, {
        ...TUESDAY_EVENING,
        endsOn: day("2027-03-31"),
      }),
    ).toBe(true);
  });

  it("tells a change of weekdays or of weeks", () => {
    expect(
      sameOccurrenceDates(TUESDAY_EVENING, {
        ...TUESDAY_EVENING,
        weekdays: [2, 4],
      }),
    ).toBe(false);
    expect(
      sameOccurrenceDates(TUESDAY_EVENING, {
        ...TUESDAY_EVENING,
        weekdays: [4],
      }),
    ).toBe(false);
    expect(
      sameOccurrenceDates(TUESDAY_EVENING, {
        ...TUESDAY_EVENING,
        everyWeeks: 2,
      }),
    ).toBe(false);
  });

  it("tells a change of period, weeks, unit or amount of a frequency", () => {
    expect(sameOccurrenceDates(timesA(3), timesA(3))).toBe(true);
    expect(sameOccurrenceDates(timesA(3), timesA(2))).toBe(false);
    expect(sameOccurrenceDates(timesA(3), timesA(3, "week", 2))).toBe(false);
    expect(sameOccurrenceDates(timesA(3), timesA(3, "month"))).toBe(false);
    expect(
      sameOccurrenceDates(HUNDRED_PAGES_A_WEEK, {
        ...HUNDRED_PAGES_A_WEEK,
        unit: "books",
      }),
    ).toBe(false);
    expect(
      sameOccurrenceDates(HUNDRED_PAGES_A_WEEK, {
        ...HUNDRED_PAGES_A_WEEK,
        amount: 120,
      }),
    ).toBe(false);
  });

  it("never matches fixed days with a frequency", () => {
    expect(sameOccurrenceDates(TUESDAY_EVENING, ONCE_A_WEEK)).toBe(false);
    expect(sameOccurrenceDates(ONCE_A_WEEK, TUESDAY_EVENING)).toBe(false);
  });
});

describe("sameEndDate", () => {
  it("compares the end dates of fixed days", () => {
    const untilMarch = onWeekdays([2], { endsOn: day("2027-03-31") });
    expect(sameEndDate(onWeekdays([2]), onWeekdays([4]))).toBe(true);
    expect(
      sameEndDate(untilMarch, onWeekdays([4], { endsOn: day("2027-03-31") })),
    ).toBe(true);
    expect(sameEndDate(untilMarch, onWeekdays([2]))).toBe(false);
    expect(sameEndDate(onWeekdays([2]), untilMarch)).toBe(false);
    expect(
      sameEndDate(untilMarch, onWeekdays([2], { endsOn: day("2027-04-01") })),
    ).toBe(false);
  });

  it("gives a frequency no end date", () => {
    expect(sameEndDate(ONCE_A_WEEK, ONCE_A_MONTH)).toBe(true);
    expect(sameEndDate(ONCE_A_WEEK, onWeekdays([2]))).toBe(true);
    expect(
      sameEndDate(ONCE_A_WEEK, onWeekdays([2], { endsOn: day("2027-03-31") })),
    ).toBe(false);
  });
});

describe("the life of a plan", () => {
  it("is active, paused or archived", () => {
    expect(statusOf(samplePlan())).toBe("active");
    expect(statusOf(samplePlan({ pausedOn: day("2026-12-10") }))).toBe(
      "paused",
    );
    expect(
      statusOf(
        samplePlan({
          pausedOn: day("2026-12-10"),
          archivedOn: day("2026-12-12"),
        }),
      ),
    ).toBe("archived");
  });

  it("ends the day before it was paused or archived, whichever came first", () => {
    expect(lastActiveDay(samplePlan())).toBeNull();
    expect(
      lastActiveDay(
        samplePlan({
          pausedOn: day("2026-12-10"),
          archivedOn: day("2026-12-12"),
        }),
      ),
    ).toEqual(day("2026-12-09"));
    expect(
      lastActiveDay(
        samplePlan({ rhythm: ONCE_A_WEEK, archivedOn: day("2026-12-12") }),
      ),
    ).toEqual(day("2026-12-11"));
  });

  it("ends on its end date when that comes before the day it stopped", () => {
    const until = (endsOn: string) => onWeekdays([2], { endsOn: day(endsOn) });
    expect(lastActiveDay(samplePlan({ rhythm: until("2026-12-20") }))).toEqual(
      day("2026-12-20"),
    );
    expect(
      lastActiveDay(
        samplePlan({
          rhythm: until("2026-12-05"),
          pausedOn: day("2026-12-10"),
        }),
      ),
    ).toEqual(day("2026-12-05"));
    expect(
      lastActiveDay(
        samplePlan({
          rhythm: until("2026-12-20"),
          pausedOn: day("2026-12-10"),
        }),
      ),
    ).toEqual(day("2026-12-09"));
    expect(
      lastActiveDay(
        samplePlan({
          rhythm: until("2026-12-09"),
          pausedOn: day("2026-12-10"),
        }),
      ),
    ).toEqual(day("2026-12-09"));
  });

  it("has ended once its end date is past", () => {
    const untilTheFifteenth = samplePlan({
      rhythm: onWeekdays([2], { endsOn: day("2026-12-15") }),
    });
    expect(hasEnded(untilTheFifteenth, day("2026-12-14"))).toBe(false);
    expect(hasEnded(untilTheFifteenth, day("2026-12-15"))).toBe(false);
    expect(hasEnded(untilTheFifteenth, day("2026-12-16"))).toBe(true);
    expect(hasEnded(samplePlan(), day("2030-01-01"))).toBe(false);
    expect(
      hasEnded(samplePlan({ rhythm: ONCE_A_WEEK }), day("2030-01-01")),
    ).toBe(false);
  });
});

describe("the presets", () => {
  it("are four home tasks counted in times: every week, every 2 weeks and every month", () => {
    expect(
      PLAN_PRESETS.map((preset) => [preset.key, preset.name, preset.rhythm]),
    ).toEqual([
      ["tidy-the-room", "Tidy the room", ONCE_A_WEEK],
      ["vacuum", "Vacuum", ONCE_EVERY_TWO_WEEKS],
      ["clean", "Clean", ONCE_EVERY_TWO_WEEKS],
      ["change-the-sheets", "Change the sheets", ONCE_A_MONTH],
    ]);
  });

  it("are valid plans of the home category, with no link and no distance", () => {
    for (const preset of PLAN_PRESETS) {
      const { rhythm } = preset;
      expect(preset.category).toBe("home");
      expect(preset.link).toBeNull();
      expect(preset.targetKm).toBeNull();
      expect(
        rhythm.kind === "frequency" && createRhythm(rhythm, preset.category).ok,
      ).toBe(true);
    }
  });
});
