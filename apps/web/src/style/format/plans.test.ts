import { describe, expect, it } from "vitest";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_STATE_LABELS,
  formatHomeUpkeep,
  formatPlanAmount,
  formatPlanDoneOn,
  formatPlanDueSince,
  formatPlanLatest,
  formatPlanOutcomes,
  formatPlanOverdue,
  formatPlanPercent,
  formatPlanPostponedFrom,
  formatPlanProgress,
  formatPlanRhythm,
  formatPlanRuleWithNext,
  formatPlanShare,
  formatPlanStreak,
  formatPlanTarget,
  formatPlanWeekday,
  formatPlansKept,
} from "./plans";

const WEDNESDAY = new Date(2026, 10, 18);

describe("the rule of a plan in a sentence", () => {
  it("names the weekdays, every day, and the time when there is one", () => {
    expect(
      formatPlanRhythm({
        kind: "weekdays",
        weekdays: [1, 3, 5],
        startTime: "18:30",
        endTime: "19:30",
      }),
    ).toBe("Every Monday, Wednesday and Friday, 18:30–19:30");
    expect(
      formatPlanRhythm({
        kind: "weekdays",
        weekdays: [7],
        startTime: "09:00",
        endTime: null,
      }),
    ).toBe("Every Sunday, 09:00");
    expect(
      formatPlanRhythm({
        kind: "weekdays",
        weekdays: [1, 2, 3, 4, 5, 6, 7],
        startTime: null,
        endTime: null,
      }),
    ).toBe("Every day");
  });

  it("gives an interval with its tolerance, in days or in weeks", () => {
    expect(
      formatPlanRhythm({
        kind: "interval",
        every: 10,
        unit: "days",
        toleranceDays: 3,
      }),
    ).toBe("Every 10 days, give or take 3");
    expect(
      formatPlanRhythm({
        kind: "interval",
        every: 2,
        unit: "weeks",
        toleranceDays: 1,
      }),
    ).toBe("Every 2 weeks, give or take 1 day");
    expect(
      formatPlanRhythm({
        kind: "interval",
        every: 1,
        unit: "weeks",
        toleranceDays: 0,
      }),
    ).toBe("Every 1 week");
  });

  it("gives the day of the month, and says what happens in a shorter month", () => {
    expect(
      formatPlanRhythm({ kind: "monthly", dayOfMonth: 1, toleranceDays: 2 }),
    ).toBe("Every month on the 1st, give or take 2 days");
    expect(
      formatPlanRhythm({ kind: "monthly", dayOfMonth: 31, toleranceDays: 0 }),
    ).toBe("Every month on the 31st, or the last day of a shorter month");
  });

  it("gives a period goal with its unit", () => {
    expect(
      formatPlanRhythm({
        kind: "goal",
        period: "week",
        unit: "pages",
        amount: 100,
      }),
    ).toBe("100 pages a week");
    expect(
      formatPlanRhythm({
        kind: "goal",
        period: "month",
        unit: "kilometres",
        amount: 42.5,
      }),
    ).toBe("42.5 km a month");
    expect(
      formatPlanRhythm({
        kind: "goal",
        period: "month",
        unit: "books",
        amount: 1,
      }),
    ).toBe("1 book a month");
  });

  it("adds the next occurrence when it is known", () => {
    const rhythm = {
      kind: "interval",
      every: 10,
      unit: "days",
      toleranceDays: 3,
    } as const;

    expect(formatPlanRuleWithNext(rhythm, WEDNESDAY)).toBe(
      "Every 10 days, give or take 3; next on Wed 18 Nov",
    );
    expect(formatPlanRuleWithNext(rhythm, null)).toBe(
      "Every 10 days, give or take 3",
    );
  });
});

describe("the figures of a plan", () => {
  it("names the weekdays from Monday", () => {
    expect([1, 7, 8].map(formatPlanWeekday)).toEqual(["Monday", "Sunday", ""]);
  });

  it("gives an amount, a progress and a percentage", () => {
    expect(formatPlanAmount(1, "episodes")).toBe("1 episode");
    expect(formatPlanAmount(3, "runs")).toBe("3 runs");
    expect(formatPlanProgress(40, 100, "pages")).toBe("40 of 100 pages");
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

  it("says since when an occurrence is late, and when it was done or moved", () => {
    expect(formatPlanOverdue(1)).toBe("Overdue by 1 day");
    expect(formatPlanOverdue(3)).toBe("Overdue by 3 days");
    expect(formatPlanDueSince(2)).toBe("Due since 2 days");
    expect(formatPlanDoneOn(WEDNESDAY)).toBe("Done on Wed 18 Nov");
    expect(formatPlanPostponedFrom(WEDNESDAY)).toBe(
      "Postponed from Wed 18 Nov",
    );
    expect(formatPlanLatest(WEDNESDAY)).toBe("By Wed 18 Nov at the latest");
  });

  it("labels every category and every state", () => {
    expect(Object.values(PLAN_CATEGORY_LABELS)).toEqual([
      "Home",
      "Gym",
      "Running",
      "Reading",
      "Series",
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
