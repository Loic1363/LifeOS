import { describe, expect, it } from "vitest";
import {
  ALL_DAY,
  calendarTitleOf,
  defaultDoneOn,
  defaultPostponeTo,
  detailLinesOf,
  isOpen,
  markOf,
  overdueTextOf,
  startsToday,
  stateLabelOf,
  lineContextOf,
  lineValueOf,
  toneOf,
  whenTextOf,
} from "./occurrence-view";
import {
  PLANS_TODAY,
  archivedPlan,
  gymPlan,
  longRunPlan,
  overdueSheetsPlan,
  plan,
  planOccurrence,
  readingGoalPlan,
  vacuumPlan,
} from "./plan-samples";
import {
  NOTHING_PLANNED,
  archivedLine,
  archivedPlans,
  nextOf,
  planGroups,
  planRow,
  plansSummary,
  ruleOf,
} from "./plan-view";

const GYM = gymPlan().next ?? planOccurrence();
const OVERDUE = overdueSheetsPlan().next ?? planOccurrence();
const GOAL = readingGoalPlan().current ?? planOccurrence();

describe("an occurrence", () => {
  it("takes the neutral home colour, or the colour of its area", () => {
    expect(
      (["home", "gym", "running", "reading", "series"] as const).map(
        (category) => toneOf(planOccurrence({ category })),
      ),
    ).toEqual(["home", "gym", "activity", "learning", "learning"]);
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
    expect(stateLabelOf(planOccurrence())).toBe("Planned");
    expect(
      stateLabelOf(planOccurrence({ state: "done", doneOn: "2026-11-17" })),
    ).toBe("Done on Tue 17 Nov");
    expect(
      stateLabelOf(
        planOccurrence({ state: "postponed", postponedFrom: "2026-11-16" }),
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
      ),
    ).toBe("Postponed");
    expect(stateLabelOf(planOccurrence({ state: "declined" }))).toBe(
      "Declined",
    );
    expect(stateLabelOf(planOccurrence({ state: "missed" }))).toBe("Missed");
  });

  it("says when it happens: its time, its distance, its progress or any time", () => {
    expect(whenTextOf(planOccurrence())).toBe(ALL_DAY);
    expect(whenTextOf(GYM)).toBe("18:30–19:30");
    expect(whenTextOf(planOccurrence({ startTime: "09:00" }))).toBe("09:00");
    expect(whenTextOf(planOccurrence({ targetKm: 8 }))).toBe("8 km or more");
    expect(whenTextOf(GOAL)).toBe("40 of 100 pages · 40 %");
  });

  it("is overdue from the day after its window, and due since its day when it has no window", () => {
    expect(overdueTextOf(planOccurrence(), PLANS_TODAY)).toBeNull();
    expect(overdueTextOf(OVERDUE, PLANS_TODAY)).toBe("Due since 2 days");
    expect(
      overdueTextOf(
        planOccurrence({
          dueOn: PLANS_TODAY,
          overdueSince: PLANS_TODAY,
        }),
        PLANS_TODAY,
      ),
    ).toBe("Overdue by 1 day");
    expect(lineValueOf(OVERDUE, PLANS_TODAY)).toBe("Due since 2 days");
    expect(lineValueOf(GYM, PLANS_TODAY)).toBe("18:30–19:30");
  });

  it("details its state, its distance beside a time, and the last day of its window", () => {
    expect(lineContextOf(planOccurrence())).toBeUndefined();
    expect(lineContextOf(planOccurrence({ windowEnd: "2026-11-20" }))).toBe(
      "By Fri 20 Nov at the latest",
    );
    expect(lineContextOf(OVERDUE)).toBeUndefined();
    expect(
      lineContextOf(
        planOccurrence({
          state: "done",
          doneOn: PLANS_TODAY,
          startTime: "09:00",
          targetKm: 8,
        }),
      ),
    ).toBe("Done on Wed 18 Nov · 8 km or more");
  });

  it("is titled with its percentage on the calendar when it is a period goal", () => {
    expect(calendarTitleOf(GYM)).toBe("Home routine");
    expect(calendarTitleOf(GOAL)).toBe("Weekly reading · 40 %");
    expect(detailLinesOf(GOAL)).toEqual(["40 of 100 pages · 40 %"]);
    expect(
      detailLinesOf(planOccurrence({ targetKm: 8, windowEnd: "2026-11-20" })),
    ).toEqual(["8 km or more", "By Fri 20 Nov at the latest"]);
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
      defaultPostponeTo(
        planOccurrence({
          dueOn: "2026-11-30",
          overdueSince: "2026-11-16",
          postponeWithin: { from: PLANS_TODAY, to: "2026-12-10" },
        }),
      ),
    ).toBe("2026-11-19");
    expect(
      defaultPostponeTo(planOccurrence({ postponeWithin: null })),
    ).toBeNull();
  });

  it("is open while planned or postponed with an action left, and starts its routine only on its day", () => {
    expect(isOpen(planOccurrence())).toBe(true);
    expect(isOpen(planOccurrence({ state: "postponed" }))).toBe(true);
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

describe("a plan row", () => {
  it("gives the rule with the distance and the linked name", () => {
    expect(ruleOf(vacuumPlan())).toBe("Every 7 days, give or take 2");
    expect(ruleOf(longRunPlan())).toBe("Every Sunday · 8 km or more");
    expect(ruleOf(gymPlan())).toBe(
      "Every Monday, Wednesday and Friday, 18:30–19:30 · Home routine",
    );
  });

  it("says what comes next: today, tomorrow, a date, a postponement, a delay, a progress or a pause", () => {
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
    expect(nextOf(overdueSheetsPlan(), PLANS_TODAY)).toBe("Due since 2 days");
    expect(nextOf(readingGoalPlan(), PLANS_TODAY)).toBe(
      "This week: 40 of 100 pages · 40 %",
    );
    expect(nextOf(plan({ next: null }), PLANS_TODAY)).toBe(NOTHING_PLANNED);
    expect(
      nextOf(
        plan({ status: "paused", pausedOn: "2026-11-10", next: null }),
        PLANS_TODAY,
      ),
    ).toBe("Paused since Tue 10 Nov");
  });

  it("carries the streak, the last occurrences and the progress of a goal", () => {
    const row = planRow(vacuumPlan(), PLANS_TODAY);

    expect(row).toMatchObject({
      tone: "home",
      streak: "3 in a row",
      flagged: false,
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
    expect(planRow(overdueSheetsPlan(), PLANS_TODAY).flagged).toBe(true);
    expect(planRow(readingGoalPlan(), PLANS_TODAY).progress).toBe(0.4);
  });

  it("offers the actions of an open occurrence only, and none for a paused plan", () => {
    const reached = readingGoalPlan();
    const done = {
      ...(reached.current ?? planOccurrence()),
      state: "done" as const,
      actions: ["miss" as const],
    };

    expect(planRow(vacuumPlan(), PLANS_TODAY).actionable?.dueOn).toBe(
      PLANS_TODAY,
    );
    expect(
      planRow({ ...reached, current: done, next: done }, PLANS_TODAY)
        .actionable,
    ).toBeNull();
    expect(
      planRow(vacuumPlan({ status: "paused" }), PLANS_TODAY).actionable,
    ).toBeNull();
  });
});

describe("the plans of the page", () => {
  const plans = [
    readingGoalPlan(),
    vacuumPlan(),
    archivedPlan(),
    gymPlan(),
    overdueSheetsPlan(),
  ];

  it("groups the plans by category, in the order of the categories, without the archived ones", () => {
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
    ]);
    expect(planGroups([archivedPlan()], PLANS_TODAY)).toEqual([]);
  });

  it("lists the archived plans with the day they were deleted", () => {
    expect(archivedPlans(plans).map((archived) => archived.name)).toEqual([
      "Water the plants",
    ]);
    expect(archivedLine(archivedPlan())).toBe(
      "Every 7 days, give or take 2 · deleted on Tue 10 Nov",
    );
  });

  it("sums up the active plans and what is due today, overdue included", () => {
    expect(plansSummary(plans, PLANS_TODAY)).toBe(
      "4 active plans · 3 due today",
    );
    expect(plansSummary([longRunPlan()], PLANS_TODAY)).toBe(
      "1 active plan · nothing due today",
    );
    expect(plansSummary([], PLANS_TODAY)).toBe(
      "0 active plans · nothing due today",
    );
  });
});
