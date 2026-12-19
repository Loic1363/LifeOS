import { describe, expect, it } from "vitest";
import {
  anyDayUntil,
  calendarTitleOf,
  defaultDoneOn,
  defaultPostponeTo,
  detailLinesOf,
  isOpen,
  markOf,
  startsToday,
  stateLabelOf,
  lineContextOf,
  lineValueOf,
  toneOf,
  whenTextOf,
} from "./occurrence-view";
import {
  PLANS_TODAY,
  WEEK_END,
  WEEK_START,
  archivedPlan,
  gymPlan,
  longRunPlan,
  plan,
  planOccurrence,
  planPeriod,
  readingGoalPlan,
  sheetsPlan,
  stretchingPlan,
  timeOfTheWeek,
  vacuumPlan,
} from "./plan-samples";
import {
  NOTHING_PLANNED,
  NO_PLAN_YET,
  THIS_MONTH,
  THIS_WEEK,
  archivedLine,
  archivedPlans,
  nextOf,
  periodProgress,
  periodWords,
  planGroups,
  planRow,
  plansSummary,
  ruleOf,
} from "./plan-view";
import { englishWording } from "../../style";

const GYM = gymPlan().next ?? planOccurrence();
const GOAL = readingGoalPlan().next ?? planOccurrence();
const TIME = timeOfTheWeek({
  planId: 7,
  category: "other",
  title: "Stretching",
});

describe("an occurrence", () => {
  it("takes the colour of its area, and a neutral one in the category Other", () => {
    expect(
      (["home", "gym", "running", "reading", "series", "other"] as const).map(
        (category) => toneOf(planOccurrence({ category })),
      ),
    ).toEqual(["home", "gym", "activity", "learning", "learning", "neutral"]);
  });

  it("has a mark as soon as it is not simply planned", () => {
    expect(markOf(planOccurrence())).toBeUndefined();
    expect(
      (["done", "declined", "postponed", "missed"] as const).map((state) =>
        markOf(planOccurrence({ state })),
      ),
    ).toEqual(["done", "declined", "postponed", "missed"]);
  });

  it("says its state, with the day it was done or the day it was moved from", () => {
    expect(stateLabelOf(planOccurrence(), englishWording)).toBe("Planned");
    expect(
      stateLabelOf(
        planOccurrence({ state: "done", doneOn: "2026-11-17" }),
        englishWording,
      ),
    ).toBe("Done on Tue 17 Nov");
    expect(
      stateLabelOf(
        planOccurrence({ state: "postponed", postponedFrom: "2026-11-16" }),
        englishWording,
      ),
    ).toBe("Postponed from Mon 16 Nov");
    expect(
      stateLabelOf(
        planOccurrence({
          dueOn: "2026-11-30",
          plannedOn: "2026-11-19",
          state: "postponed",
          postponedFrom: "2026-11-30",
        }),
        englishWording,
      ),
    ).toBe("Postponed");
    expect(
      stateLabelOf(planOccurrence({ state: "declined" }), englishWording),
    ).toBe("Declined");
    expect(
      stateLabelOf(planOccurrence({ state: "missed" }), englishWording),
    ).toBe("Missed");
  });

  it("says when it happens: its time, its distance, its progress or any time", () => {
    expect(whenTextOf(planOccurrence(), englishWording)).toBe(
      "Any time of the day",
    );
    expect(whenTextOf(GYM, englishWording)).toBe("18:30–19:30");
    expect(
      whenTextOf(planOccurrence({ startTime: "09:00" }), englishWording),
    ).toBe("09:00");
    expect(whenTextOf(planOccurrence({ targetKm: 8 }), englishWording)).toBe(
      "8 km or more",
    );
    expect(whenTextOf(GOAL, englishWording)).toBe("40 of 100 pages · 40 %");
  });

  it("says until when one time of a frequency can be done, while it is open", () => {
    expect(anyDayUntil(WEEK_END, englishWording)).toBe(
      "Any day until Sun 22 Nov",
    );
    expect(whenTextOf(TIME, englishWording)).toBe("Any day until Sun 22 Nov");
    expect(
      whenTextOf(
        timeOfTheWeek({ state: "done", doneOn: "2026-11-17" }),
        englishWording,
      ),
    ).toBe("Any time of the day");
  });

  it("gives its line the same words, whatever the day", () => {
    expect(lineValueOf(GYM, englishWording)).toBe("18:30–19:30");
    expect(lineValueOf(TIME, englishWording)).toBe("Any day until Sun 22 Nov");
    expect(
      lineValueOf(planOccurrence({ dueOn: "2026-11-10" }), englishWording),
    ).toBe("Any time of the day");
  });

  it("details its state and its distance beside a time", () => {
    expect(lineContextOf(planOccurrence(), englishWording)).toBeUndefined();
    expect(lineContextOf(TIME, englishWording)).toBeUndefined();
    expect(
      lineContextOf(
        planOccurrence({
          state: "done",
          doneOn: PLANS_TODAY,
          startTime: "09:00",
          targetKm: 8,
        }),
        englishWording,
      ),
    ).toBe("Done on Wed 18 Nov · 8 km or more");
    expect(
      lineContextOf(planOccurrence({ state: "missed" }), englishWording),
    ).toBe("Missed");
  });

  it("is titled with its percentage on the calendar when it carries an amount", () => {
    expect(calendarTitleOf(GYM, englishWording)).toBe("Home routine");
    expect(calendarTitleOf(TIME, englishWording)).toBe("Stretching");
    expect(calendarTitleOf(GOAL, englishWording)).toBe("Weekly reading · 40 %");
    expect(detailLinesOf(GOAL, englishWording)).toEqual([
      "40 of 100 pages · 40 %",
    ]);
    expect(detailLinesOf(TIME, englishWording)).toEqual([]);
    expect(
      detailLinesOf(planOccurrence({ targetKm: 8 }), englishWording),
    ).toEqual(["8 km or more"]);
  });

  it("is done today when today is allowed, and on the last allowed day otherwise", () => {
    expect(defaultDoneOn(planOccurrence(), PLANS_TODAY)).toBe(PLANS_TODAY);
    expect(
      defaultDoneOn(
        planOccurrence({
          doneWithin: { from: "2026-11-10", to: "2026-11-15" },
        }),
        PLANS_TODAY,
      ),
    ).toBe("2026-11-15");
    expect(
      defaultDoneOn(planOccurrence({ doneWithin: null }), PLANS_TODAY),
    ).toBeNull();
  });

  it("is done on the day it is asked for when that day is allowed", () => {
    expect(defaultDoneOn(TIME, "2026-11-17")).toBe("2026-11-17");
    expect(defaultDoneOn(TIME, WEEK_START)).toBe(WEEK_START);
    expect(defaultDoneOn(TIME, "2026-11-20")).toBe(PLANS_TODAY);
    expect(defaultDoneOn(TIME, "2026-11-15")).toBe(PLANS_TODAY);
  });

  it("is postponed to the next day by default, when there is one", () => {
    expect(
      defaultPostponeTo(
        planOccurrence({
          postponeWithin: { from: PLANS_TODAY, to: "2026-11-20" },
        }),
      ),
    ).toBe("2026-11-19");
    expect(defaultPostponeTo(planOccurrence())).toBe(PLANS_TODAY);
    expect(
      defaultPostponeTo(
        planOccurrence({
          dueOn: "2026-11-22",
          postponeWithin: { from: PLANS_TODAY, to: "2026-11-28" },
        }),
      ),
    ).toBe("2026-11-23");
    expect(
      defaultPostponeTo(planOccurrence({ postponeWithin: null })),
    ).toBeNull();
    expect(defaultPostponeTo(TIME)).toBeNull();
  });

  it("is open while planned or postponed with an action left, and starts its routine only on its day", () => {
    expect(isOpen(planOccurrence())).toBe(true);
    expect(isOpen(planOccurrence({ state: "postponed" }))).toBe(true);
    expect(isOpen(TIME)).toBe(true);
    expect(isOpen(planOccurrence({ actions: [] }))).toBe(false);
    expect(isOpen(planOccurrence({ state: "done", actions: ["reset"] }))).toBe(
      false,
    );
    expect(startsToday(GYM, PLANS_TODAY)).toBe(true);
    expect(startsToday(GYM, "2026-11-17")).toBe(false);
    expect(startsToday(planOccurrence(), PLANS_TODAY)).toBe(false);
    expect(startsToday({ ...GYM, state: "done" }, PLANS_TODAY)).toBe(false);
  });
});

describe("the period of a routine", () => {
  it("is this week when it ends with the week that holds today, even when it began after Monday", () => {
    expect(periodWords({ from: WEEK_START, to: WEEK_END }, PLANS_TODAY)).toBe(
      THIS_WEEK,
    );
    expect(periodWords({ from: PLANS_TODAY, to: WEEK_END }, PLANS_TODAY)).toBe(
      THIS_WEEK,
    );
    expect(THIS_WEEK).toBe("This week");
  });

  it("is this month when it ends with the month that holds today", () => {
    expect(
      periodWords({ from: "2026-11-01", to: "2026-11-30" }, PLANS_TODAY),
    ).toBe(THIS_MONTH);
    expect(THIS_MONTH).toBe("This month");
  });

  it("is named by its last day otherwise: several weeks, or a week that does not hold today", () => {
    expect(periodWords({ from: "2026-11-09", to: WEEK_END }, PLANS_TODAY)).toBe(
      "Until Sun 22 Nov",
    );
    expect(
      periodWords({ from: "2026-11-09", to: "2026-11-15" }, PLANS_TODAY),
    ).toBe("Until Sun 15 Nov");
    expect(
      periodWords({ from: "2026-11-23", to: "2026-11-29" }, PLANS_TODAY),
    ).toBe("Until Sun 29 Nov");
  });

  it("gives its progress, with a percentage unless it is counted in times", () => {
    expect(periodProgress(planPeriod())).toBe("1 of 3 times");
    expect(periodProgress(planPeriod({ target: 1, amount: 0 }))).toBe(
      "0 of 1 time",
    );
    expect(
      periodProgress(
        planPeriod({ unit: "pages", target: 100, amount: 40, percent: 40 }),
      ),
    ).toBe("40 of 100 pages · 40 %");
  });
});

describe("a routine row", () => {
  it("gives the rule with the distance and the linked name", () => {
    expect(ruleOf(vacuumPlan())).toBe("Every Wednesday");
    expect(ruleOf(longRunPlan())).toBe("Every Sunday · 8 km or more");
    expect(ruleOf(gymPlan())).toBe(
      "Every Monday, Wednesday and Friday at 18:30–19:30 · Home routine",
    );
    expect(ruleOf(stretchingPlan())).toBe("3 times a week");
    expect(ruleOf(sheetsPlan())).toBe("1 time every 2 weeks");
    expect(ruleOf(readingGoalPlan())).toBe("100 pages a week");
  });

  it("says what comes next on fixed days: today, tomorrow, a date, a postponement or a pause", () => {
    expect(nextOf(vacuumPlan(), PLANS_TODAY)).toBe("Today");
    expect(nextOf(gymPlan(), PLANS_TODAY)).toBe("Today · 18:30–19:30");
    expect(nextOf(longRunPlan(), PLANS_TODAY)).toBe("Sun 22 Nov");
    expect(
      nextOf(
        plan({ next: planOccurrence({ dueOn: "2026-11-19" }) }),
        PLANS_TODAY,
      ),
    ).toBe("Tomorrow");
    expect(
      nextOf(
        plan({
          next: planOccurrence({
            dueOn: "2026-11-16",
            plannedOn: "2026-11-19",
            state: "postponed",
          }),
        }),
        PLANS_TODAY,
      ),
    ).toBe("Postponed to tomorrow");
    expect(nextOf(plan({ next: null }), PLANS_TODAY)).toBe(NOTHING_PLANNED);
    expect(
      nextOf(
        plan({ status: "paused", pausedOn: "2026-11-10", next: null }),
        PLANS_TODAY,
      ),
    ).toBe("Paused since Tue 10 Nov");
  });

  it("says where a frequency stands in its period", () => {
    expect(nextOf(stretchingPlan(), PLANS_TODAY)).toBe(
      "This week: 1 of 3 times",
    );
    expect(nextOf(sheetsPlan(), PLANS_TODAY)).toBe(
      "Until Sun 22 Nov: 0 of 1 time",
    );
    expect(nextOf(readingGoalPlan(), PLANS_TODAY)).toBe(
      "This week: 40 of 100 pages · 40 %",
    );
    expect(
      nextOf(
        stretchingPlan({ status: "paused", pausedOn: "2026-11-10" }),
        PLANS_TODAY,
      ),
    ).toBe("Paused since Tue 10 Nov");
    expect(nextOf(stretchingPlan({ period: null }), PLANS_TODAY)).toBe(
      NOTHING_PLANNED,
    );
  });

  it("carries the streak and the last occurrences, and no progress on fixed days", () => {
    const row = planRow(vacuumPlan(), PLANS_TODAY);

    expect(row).toMatchObject({
      tone: "home",
      rule: "Every Wednesday",
      next: "Today",
      streak: "3 in a row",
      progress: null,
    });
    expect(row.recent).toEqual([
      { key: "2026-10-28", state: "missed", label: "Missed on Wed 28 Oct" },
      { key: "2026-11-04", state: "done", label: "Done on Wed 4 Nov" },
      {
        key: "2026-11-11",
        state: "done",
        label: "Done on Thu 12 Nov, after a postponement",
      },
    ]);
  });

  it("takes its progress from the period of a frequency, never above the whole", () => {
    expect(planRow(stretchingPlan(), PLANS_TODAY)).toMatchObject({
      tone: "neutral",
      next: "This week: 1 of 3 times",
      progress: 1 / 3,
    });
    expect(planRow(readingGoalPlan(), PLANS_TODAY).progress).toBe(0.4);
    expect(planRow(sheetsPlan(), PLANS_TODAY).progress).toBe(0);
    expect(
      planRow(
        readingGoalPlan({
          period: planPeriod({ unit: "pages", target: 100, amount: 120 }),
        }),
        PLANS_TODAY,
      ).progress,
    ).toBe(1);
    expect(
      planRow(
        stretchingPlan({ period: planPeriod({ target: 0, amount: 0 }) }),
        PLANS_TODAY,
      ).progress,
    ).toBeNull();
  });

  it("acts on the next occurrence on fixed days, and on the occurrence its period gives for a frequency", () => {
    const stretching = stretchingPlan({ next: null });

    expect(planRow(vacuumPlan(), PLANS_TODAY).actionable?.dueOn).toBe(
      PLANS_TODAY,
    );
    expect(planRow(stretching, PLANS_TODAY).actionable).toEqual(
      stretching.period?.toActOn,
    );
    expect(planRow(stretching, PLANS_TODAY).actionable).toMatchObject({
      planId: 7,
      dueOn: "2026-11-17",
      onAnyDay: true,
    });
    expect(planRow(readingGoalPlan(), PLANS_TODAY).actionable).toEqual(GOAL);
  });

  it("offers no action once nothing is left to act on, nor for a paused routine", () => {
    const settled = timeOfTheWeek({
      planId: 7,
      state: "done",
      doneOn: PLANS_TODAY,
      actions: ["reset"],
    });

    expect(
      planRow(
        stretchingPlan({ period: planPeriod({ toActOn: null }) }),
        PLANS_TODAY,
      ).actionable,
    ).toBeNull();
    expect(
      planRow(
        stretchingPlan({ period: planPeriod({ toActOn: settled }) }),
        PLANS_TODAY,
      ).actionable,
    ).toBeNull();
    expect(
      planRow(vacuumPlan({ status: "paused" }), PLANS_TODAY).actionable,
    ).toBeNull();
    expect(
      planRow(stretchingPlan({ status: "paused" }), PLANS_TODAY).actionable,
    ).toBeNull();
    expect(planRow(plan({ next: null }), PLANS_TODAY).actionable).toBeNull();
  });
});

describe("the routines of the page", () => {
  const plans = [
    stretchingPlan(),
    readingGoalPlan(),
    vacuumPlan(),
    archivedPlan(),
    gymPlan(),
    sheetsPlan(),
  ];

  it("groups the routines by category, in the order of the categories, Other last, without the archived ones", () => {
    expect(
      planGroups(plans, PLANS_TODAY).map((group) => [
        group.label,
        group.tone,
        group.rows.map((row) => row.plan.name),
      ]),
    ).toEqual([
      ["Home", "home", ["Vacuum", "Change the sheets"]],
      ["Gym", "gym", ["Home routine"]],
      ["Reading", "learning", ["Weekly reading"]],
      ["Other", "neutral", ["Stretching"]],
    ]);
    expect(planGroups([archivedPlan()], PLANS_TODAY)).toEqual([]);
  });

  it("lists the archived routines with the day they were deleted", () => {
    expect(archivedPlans(plans).map((archived) => archived.name)).toEqual([
      "Water the plants",
    ]);
    expect(archivedLine(archivedPlan())).toBe(
      "Every Wednesday · deleted on Tue 10 Nov",
    );
  });

  it("sums up the active routines and what is due today on a fixed day", () => {
    expect(plansSummary(plans, PLANS_TODAY)).toBe(
      "5 active routines · 2 due today",
    );
    expect(plansSummary([longRunPlan()], PLANS_TODAY)).toBe(
      "1 active routine · nothing due today",
    );
    expect(
      plansSummary([stretchingPlan(), readingGoalPlan()], PLANS_TODAY),
    ).toBe("2 active routines · nothing due today");
    expect(plansSummary([], PLANS_TODAY)).toBe(
      "0 active routines · nothing due today",
    );
  });

  it("says what a routine is while there is none", () => {
    expect(NO_PLAN_YET).toBe(
      "No routine yet. A routine is something you do again and again: on fixed days, or a number of times in a week or a month.",
    );
  });
});
