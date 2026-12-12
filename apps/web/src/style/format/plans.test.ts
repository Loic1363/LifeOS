import { describe, expect, it } from "vitest";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_STATE_LABELS,
  formatHomeUpkeep,
  formatPlanAmount,
  formatPlanDoneOn,
  formatPlanOutcomes,
  formatPlanPercent,
  formatPlanPeriod,
  formatPlanPostponedFrom,
  formatPlanProgress,
  formatPlanRhythm,
  formatPlanShare,
  formatPlanStreak,
  formatPlanTarget,
  formatPlanUnit,
  formatPlanWeekday,
  formatPlansKept,
  formatRoutineSentence,
  type PlanRhythmWords,
} from "./plans";

const WEDNESDAY = new Date(2026, 10, 18);

function onDays(
  weekdays: readonly number[],
  changes: Partial<Extract<PlanRhythmWords, { kind: "weekdays" }>> = {},
): PlanRhythmWords {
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

function counted(
  amount: number,
  unit: Extract<PlanRhythmWords, { kind: "frequency" }>["unit"],
  period: "week" | "month" = "week",
  everyWeeks = 1,
): PlanRhythmWords {
  return { kind: "frequency", period, everyWeeks, unit, amount };
}

describe("the rule of a routine on fixed days", () => {
  it("names the days, and the time when there is one", () => {
    expect(formatPlanRhythm(onDays([2, 5], { startTime: "19:00" }))).toBe(
      "Every Tuesday and Friday at 19:00",
    );
    expect(
      formatPlanRhythm(
        onDays([1, 3, 5], { startTime: "18:30", endTime: "19:30" }),
      ),
    ).toBe("Every Monday, Wednesday and Friday at 18:30–19:30");
    expect(formatPlanRhythm(onDays([7]))).toBe("Every Sunday");
  });

  it("says Every day when the seven days are chosen", () => {
    expect(formatPlanRhythm(onDays([1, 2, 3, 4, 5, 6, 7]))).toBe("Every day");
    expect(
      formatPlanRhythm(onDays([1, 2, 3, 4, 5, 6, 7], { startTime: "07:00" })),
    ).toBe("Every day at 07:00");
  });

  it("says every how many weeks it repeats", () => {
    expect(formatPlanRhythm(onDays([1], { everyWeeks: 2 }))).toBe(
      "Every 2 weeks on Monday",
    );
    expect(
      formatPlanRhythm(onDays([2, 5], { everyWeeks: 3, startTime: "19:00" })),
    ).toBe("Every 3 weeks on Tuesday and Friday at 19:00");
    expect(
      formatPlanRhythm(onDays([1, 2, 3, 4, 5, 6, 7], { everyWeeks: 2 })),
    ).toBe("Every 2 weeks, every day");
  });
});

describe("the rule of a routine counted over a period", () => {
  it("gives a number of times a week, every few weeks or a month", () => {
    expect(formatPlanRhythm(counted(3, "times"))).toBe("3 times a week");
    expect(formatPlanRhythm(counted(1, "times", "week", 2))).toBe(
      "1 time every 2 weeks",
    );
    expect(formatPlanRhythm(counted(1, "times", "month"))).toBe(
      "1 time a month",
    );
  });

  it("gives an amount with its unit", () => {
    expect(formatPlanRhythm(counted(70, "pages"))).toBe("70 pages a week");
    expect(formatPlanRhythm(counted(42.5, "kilometres", "month"))).toBe(
      "42.5 km a month",
    );
    expect(formatPlanRhythm(counted(1, "books", "month"))).toBe(
      "1 book a month",
    );
    expect(formatPlanRhythm(counted(2, "episodes", "week", 4))).toBe(
      "2 episodes every 4 weeks",
    );
  });

  it("names the period on its own, a month whatever the weeks", () => {
    expect(formatPlanPeriod("week", 1)).toBe("a week");
    expect(formatPlanPeriod("week", 2)).toBe("every 2 weeks");
    expect(formatPlanPeriod("week", 4)).toBe("every 4 weeks");
    expect(formatPlanPeriod("month", 1)).toBe("a month");
    expect(formatPlanPeriod("month", 3)).toBe("a month");
  });

  it("names the unit on its own, in the singular for one", () => {
    expect(formatPlanUnit(1, "times")).toBe("time");
    expect(formatPlanUnit(3, "times")).toBe("times");
    expect(formatPlanUnit(0, "pages")).toBe("pages");
    expect(formatPlanUnit(1, "books")).toBe("book");
    expect(formatPlanUnit(2, "episodes")).toBe("episodes");
    expect(formatPlanUnit(1, "runs")).toBe("run");
    expect(formatPlanUnit(5, "kilometres")).toBe("km");
  });
});

describe("the sentence of a routine", () => {
  it("reads the name, then the rule in lower case", () => {
    expect(
      formatRoutineSentence("Yoga", onDays([2, 5], { startTime: "19:00" })),
    ).toBe("Yoga, every Tuesday and Friday at 19:00");
    expect(formatRoutineSentence("Stretching", counted(3, "times"))).toBe(
      "Stretching, 3 times a week",
    );
    expect(
      formatRoutineSentence("Vacuum", onDays([1], { everyWeeks: 2 })),
    ).toBe("Vacuum, every 2 weeks on Monday");
  });

  it("reads the rule alone while the routine has no name, and leaves the spaces around a name out", () => {
    expect(formatRoutineSentence("", onDays([1, 2, 3, 4, 5, 6, 7]))).toBe(
      "every day",
    );
    expect(formatRoutineSentence("   ", counted(70, "pages"))).toBe(
      "70 pages a week",
    );
    expect(formatRoutineSentence("  Yoga ", onDays([7]))).toBe(
      "Yoga, every Sunday",
    );
  });
});

describe("the figures of a routine", () => {
  it("names the weekdays from Monday", () => {
    expect([1, 7, 8].map(formatPlanWeekday)).toEqual(["Monday", "Sunday", ""]);
  });

  it("gives an amount, a progress and a percentage", () => {
    expect(formatPlanAmount(1, "episodes")).toBe("1 episode");
    expect(formatPlanAmount(3, "runs")).toBe("3 runs");
    expect(formatPlanAmount(1, "times")).toBe("1 time");
    expect(formatPlanAmount(2, "times")).toBe("2 times");
    expect(formatPlanProgress(40, 100, "pages")).toBe("40 of 100 pages");
    expect(formatPlanProgress(1, 3, "times")).toBe("1 of 3 times");
    expect(formatPlanProgress(12.5, 30, "kilometres")).toBe("12.5 of 30 km");
    expect(formatPlanPercent(140)).toBe("140 %");
  });

  it("gives a share, or a dash while nothing is settled", () => {
    expect(formatPlanShare(0.75)).toBe("75 %");
    expect(formatPlanShare(1 / 6)).toBe("17 %");
    expect(formatPlanShare(null)).toBe("–");
  });

  it("gives a streak, a distance and the outcomes", () => {
    expect(formatPlanStreak(0)).toBe("No streak");
    expect(formatPlanStreak(4)).toBe("4 in a row");
    expect(formatPlanTarget(8)).toBe("8 km or more");
    expect(formatPlanOutcomes({ done: 9, declined: 1, missed: 2 })).toBe(
      "9 done · 1 declined · 2 missed",
    );
    expect(formatHomeUpkeep({ done: 9, declined: 1, missed: 2 })).toBe(
      "9 done · 1 declined · 2 missed in 30 days",
    );
    expect(formatPlansKept(30, 40)).toBe("30 of 40 kept");
  });

  it("says when an occurrence was done or moved", () => {
    expect(formatPlanDoneOn(WEDNESDAY)).toBe("Done on Wed 18 Nov");
    expect(formatPlanPostponedFrom(WEDNESDAY)).toBe(
      "Postponed from Wed 18 Nov",
    );
  });

  it("labels every category, Other included, and every state", () => {
    expect(Object.values(PLAN_CATEGORY_LABELS)).toEqual([
      "Home",
      "Gym",
      "Running",
      "Reading",
      "Series",
      "Other",
    ]);
    expect(Object.values(PLAN_STATE_LABELS)).toEqual([
      "Planned",
      "Done",
      "Declined",
      "Postponed",
      "Missed",
    ]);
  });
});
