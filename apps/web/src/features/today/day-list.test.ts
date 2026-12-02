import {
  goalsSchema,
  type DayInput,
  type GymDayResponse,
  type GymWeek,
  type LearningDayResponse,
  type Plan,
  type PlanDayResponse,
  type PlanOccurrence,
  type RunningWeek,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import { garminRun } from "../../../test/fake-garmin-api";
import { typicalWorkout } from "../../../test/gym-fixtures";
import {
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  overdueSheetsPlan,
  plan,
  planOccurrence,
  readingGoalPlan,
  vacuumPlan,
} from "../plans/plan-samples";
import {
  DONE,
  NOTHING_THAT_DAY,
  NOTHING_TODAY,
  TO_DO,
  TO_DO_TODAY,
  TO_WATCH,
  dayList,
  type DayListSources,
} from "./day-list";
import {
  GOAL_REACHED,
  GYM_THIS_WEEK,
  RUNNING_THIS_WEEK,
} from "./day-list-goals";
import { ESTIMATED_WEIGHT, NOT_LOGGED } from "./day-list-log";
import {
  ENDS_TODAY,
  ENDS_TOMORROW,
  type DayLine,
  type DayListGroup,
} from "./day-list-model";
import { LONGEST_RUN, OVERDUE } from "./day-list-plans";

const TODAY = PLANS_TODAY;
const YESTERDAY = "2026-11-17";
const WEEK = { isoWeek: "2026-W47", from: "2026-11-16", to: "2026-11-22" };

const EVERYTHING_LOGGED: DayInput = {
  weightKg: 82.45,
  drinks: [{ type: "water", quantity: 2 }],
  mood: 4,
  energy: 3,
};

function planDay(
  items: readonly PlanOccurrence[],
  overrides: Partial<PlanDayResponse> = {},
): PlanDayResponse {
  return {
    date: TODAY,
    today: TODAY,
    hasPlans: true,
    items: [...items],
    next: null,
    ...overrides,
  };
}

function gymWeek(sessions: number, target = 3): GymWeek {
  return { ...WEEK, sessions, target };
}

function runningWeek(distanceM: number): RunningWeek {
  return { ...WEEK, distanceM, runs: 2 };
}

function plansOf(...plans: readonly Plan[]): DayListSources["plans"] {
  return { today: TODAY, plans: [...plans] };
}

function readingGoal(
  amount: number,
  overrides: Partial<PlanOccurrence> = {},
): PlanOccurrence {
  const current = readingGoalPlan().current ?? planOccurrence();
  return {
    ...current,
    goal: {
      period: "week",
      unit: "pages",
      target: 100,
      amount,
      percent: amount,
    },
    ...overrides,
  };
}

function readingPlan(occurrence: PlanOccurrence): Plan {
  return readingGoalPlan({ current: occurrence, next: occurrence });
}

function listOf(
  sources: Partial<DayListSources> = {},
): readonly DayListGroup[] {
  const list = dayList({
    day: dayResponse(TODAY),
    today: TODAY,
    ...sources,
  });
  if (list === null) {
    throw new Error("The day list is still loading");
  }
  return list.groups;
}

function groupOf(
  groups: readonly DayListGroup[],
  title: string,
): DayListGroup | undefined {
  return groups.find((group) => group.title === title);
}

function linesOf(
  sources: Partial<DayListSources>,
  title: string,
): readonly DayLine[] {
  return groupOf(listOf(sources), title)?.lines ?? [];
}

function namesOf(lines: readonly DayLine[]): readonly string[] {
  return lines.map((line) => line.name);
}

function lineNamed(
  sources: Partial<DayListSources>,
  title: string,
  name: string,
): DayLine {
  const found = linesOf(sources, title).find((line) => line.name === name);
  if (found === undefined) {
    throw new Error(`No line of ${title} is named ${name}`);
  }
  return found;
}

function textsOf(groups: readonly DayListGroup[]): readonly string[] {
  return groups.flatMap((group) =>
    group.lines.flatMap((line) => [
      line.name,
      line.value,
      line.context ?? "",
      line.chip?.text ?? "",
      line.progress?.text ?? "",
    ]),
  );
}

const OVERDUE_SHEETS = overdueSheetsPlan().next ?? planOccurrence();
const VACUUM = vacuumPlan().next ?? planOccurrence();
const GYM_NEXT = gymPlan().next ?? planOccurrence();
const LONG_RUN_NEXT = longRunPlan().next ?? planOccurrence();

const LONG_RUN_DONE = planOccurrence({
  planId: 4,
  category: "running",
  title: "Long run",
  targetKm: 8,
  state: "done",
  doneOn: TODAY,
  resolvedBy: "automatic",
  actions: ["decline"],
});

const DECLINED = planOccurrence({
  planId: 8,
  title: "Tidy the room",
  state: "declined",
  resolvedBy: "manual",
  actions: ["reset"],
});

const MORNING_RUN = garminRun(71, TODAY, 10_000, {
  startLocal: `${TODAY}T09:30:00`,
  durationSeconds: 3260,
});

function learningDay(episodes: number, pagesRead: number): LearningDayResponse {
  return {
    date: TODAY,
    viewings: [],
    reading: [],
    totals: {
      episodes,
      episodesByAudio: { english: episodes, french: 0 },
      pagesRead,
    },
    watching: [],
    books: [],
  };
}

function gymDay(): GymDayResponse {
  const workout = typicalWorkout({
    routineName: "Core and legs",
    start: "19:15",
    durationSeconds: 1200,
  });
  return {
    date: TODAY,
    workouts: [workout],
    summary: { workouts: 1, exercises: 3, sets: 9, session: true },
  };
}

describe("the list of a day", () => {
  it("is not built while the day or today is unknown", () => {
    expect(dayList({ day: undefined, today: TODAY })).toBeNull();
    expect(dayList({ day: dayResponse(TODAY), today: undefined })).toBeNull();
  });

  it("holds only the groups that have a line, in the order to do, to watch, done", () => {
    expect(listOf().map((group) => group.title)).toEqual([TO_DO_TODAY]);
    expect(
      listOf({
        day: dayResponse(TODAY, { mood: 4 }),
        gymWeek: gymWeek(1),
      }).map((group) => [group.key, group.title]),
    ).toEqual([
      ["todo", TO_DO_TODAY],
      ["watch", TO_WATCH],
      ["done", DONE],
    ]);
  });

  it("says that nothing is there in the words of today or of another day", () => {
    expect(dayList({ day: dayResponse(TODAY), today: TODAY })?.emptyNote).toBe(
      NOTHING_TODAY,
    );
    expect(
      dayList({ day: dayResponse(YESTERDAY), today: TODAY })?.emptyNote,
    ).toBe(NOTHING_THAT_DAY);
  });
});

describe("To do today", () => {
  it("lists the open plans as the API orders them, overdue first, then what is asked every day, then the next plan", () => {
    const [todo] = listOf({
      planDay: planDay([OVERDUE_SHEETS, VACUUM, GYM_NEXT], {
        next: LONG_RUN_NEXT,
      }),
    });

    expect(namesOf(todo?.lines ?? [])).toEqual([
      "Change the sheets",
      "Vacuum",
      "Home routine",
      "Weight",
      "Drinks",
      "Mood and energy",
      "Next: Long run",
    ]);
    expect(todo?.count).toBe(6);
  });

  it("flags an overdue plan with its chip and keeps its actions", () => {
    expect(
      lineNamed(
        { planDay: planDay([OVERDUE_SHEETS]) },
        TO_DO_TODAY,
        "Change the sheets",
      ),
    ).toMatchObject({
      mark: "planned",
      area: "home",
      areaLabel: "Home",
      value: "Due since 2 days",
      flagged: true,
      chip: { text: OVERDUE, tone: "problem" },
      action: { kind: "occurrence", occurrence: OVERDUE_SHEETS },
    });
  });

  it("shows when a plan is due and the last day of its window", () => {
    const line = lineNamed(
      { planDay: planDay([VACUUM, GYM_NEXT]) },
      TO_DO_TODAY,
      "Vacuum",
    );

    expect(line.value).toBe("Any time of the day");
    expect(line.context).toBe("By Fri 20 Nov at the latest");
    expect(line.flagged).toBeUndefined();
    expect(line.chip).toBeUndefined();
    expect(
      lineNamed(
        { planDay: planDay([VACUUM, GYM_NEXT]) },
        TO_DO_TODAY,
        "Home routine",
      ),
    ).toMatchObject({ area: "gym", areaLabel: "Gym", value: "18:30–19:30" });
  });

  it("keeps a postponed plan to do, with the day it comes from", () => {
    const postponed = planOccurrence({
      planId: 9,
      title: "Clean",
      dueOn: "2026-11-16",
      plannedOn: TODAY,
      state: "postponed",
      postponedFrom: "2026-11-16",
      resolvedBy: "manual",
    });

    expect(
      lineNamed({ planDay: planDay([postponed]) }, TO_DO_TODAY, "Clean"),
    ).toMatchObject({
      mark: "postponed",
      context: "Postponed from Mon 16 Nov",
    });
  });

  it("gives no action to a plan that allows none", () => {
    const fixed = planOccurrence({
      actions: [],
      doneWithin: null,
      postponeWithin: null,
    });

    expect(
      lineNamed({ planDay: planDay([fixed]) }, TO_DO_TODAY, "Vacuum").action,
    ).toBeUndefined();
  });

  it("asks for the weight while none is logged, and again while it is only estimated", () => {
    expect(lineNamed({}, TO_DO_TODAY, "Weight")).toMatchObject({
      mark: "planned",
      area: "body",
      value: NOT_LOGGED,
      action: { kind: "log", section: "body", label: "Log weight" },
    });
    expect(
      lineNamed(
        {
          day: dayResponse(TODAY, { weightKg: 100.8, weightEstimated: true }),
        },
        TO_DO_TODAY,
        "Weight",
      ).value,
    ).toBe(ESTIMATED_WEIGHT);
    expect(
      namesOf(
        linesOf({ day: dayResponse(TODAY, { weightKg: 82.45 }) }, TO_DO_TODAY),
      ),
    ).toEqual(["Drinks", "Mood and energy"]);
  });

  it("asks for the drinks while the day has no serving of any kind", () => {
    expect(lineNamed({}, TO_DO_TODAY, "Drinks")).toMatchObject({
      area: "drinks",
      value: NOT_LOGGED,
      action: { kind: "log", section: "drinks", label: "Log drinks" },
    });
    expect(
      namesOf(
        linesOf(
          {
            day: dayResponse(TODAY, {
              drinks: [{ type: "coffee", quantity: 1 }],
            }),
          },
          TO_DO_TODAY,
        ),
      ),
    ).toEqual(["Weight", "Mood and energy"]);
  });

  it("asks for mood and energy while both are empty", () => {
    expect(lineNamed({}, TO_DO_TODAY, "Mood and energy")).toMatchObject({
      area: "neutral",
      areaLabel: "Day",
      action: { kind: "log", section: "scores" },
    });
    expect(
      namesOf(linesOf({ day: dayResponse(TODAY, { energy: 3 }) }, TO_DO_TODAY)),
    ).toEqual(["Weight", "Drinks"]);
  });

  it("never asks for an outing, a workout or learning", () => {
    expect(namesOf(linesOf({}, TO_DO_TODAY))).toEqual([
      "Weight",
      "Drinks",
      "Mood and energy",
    ]);
  });

  it("names the next plan with its day and time, uncounted, leading to all the plans", () => {
    const tomorrow = {
      ...GYM_NEXT,
      dueOn: "2026-11-19",
      plannedOn: "2026-11-19",
    };
    const line = lineNamed(
      {
        day: dayResponse(TODAY, EVERYTHING_LOGGED),
        planDay: planDay([], { next: tomorrow }),
      },
      TO_DO_TODAY,
      "Next: Home routine",
    );

    expect(line).toMatchObject({
      mark: "upcoming",
      area: "gym",
      value: "Tomorrow, 18:30–19:30",
      context: "Thu 19 Nov",
      action: { kind: "plans" },
      uncounted: true,
    });
    expect(
      groupOf(
        listOf({
          day: dayResponse(TODAY, EVERYTHING_LOGGED),
          planDay: planDay([], { next: tomorrow }),
        }),
        TO_DO_TODAY,
      )?.count,
    ).toBe(0);
  });

  it("gives the date of a next plan that is further away, with its distance when it has one", () => {
    const line = lineNamed(
      { planDay: planDay([], { next: LONG_RUN_NEXT }) },
      TO_DO_TODAY,
      "Next: Long run",
    );

    expect(line.value).toBe("Sun 22 Nov, 8 km or more");
    expect(line.context).toBeUndefined();
  });

  it("is titled To do on another day, without the next plan", () => {
    const groups = listOf({
      day: dayResponse(YESTERDAY),
      planDay: planDay([], { date: YESTERDAY, next: LONG_RUN_NEXT }),
    });

    expect(groups.map((group) => group.title)).toEqual([TO_DO]);
    expect(namesOf(groups[0]?.lines ?? [])).toEqual([
      "Weight",
      "Drinks",
      "Mood and energy",
    ]);
  });

  it("keeps a missed plan of another day to do, flagged", () => {
    const missed = planOccurrence({
      dueOn: YESTERDAY,
      state: "missed",
      resolvedBy: "automatic",
      actions: ["done"],
    });

    expect(
      lineNamed(
        {
          day: dayResponse(YESTERDAY),
          planDay: planDay([missed], { date: YESTERDAY }),
        },
        TO_DO,
        "Vacuum",
      ),
    ).toMatchObject({ mark: "missed", flagged: true, context: "Missed" });
  });

  it("ignores the plans of another day than the one shown", () => {
    expect(
      namesOf(
        linesOf(
          { planDay: planDay([VACUUM], { date: YESTERDAY }) },
          TO_DO_TODAY,
        ),
      ),
    ).toEqual(["Weight", "Drinks", "Mood and energy"]);
  });
});

describe("To watch", () => {
  it("lists the gym week below its target with what is missing and when it ends", () => {
    expect(
      lineNamed({ gymWeek: gymWeek(2) }, TO_WATCH, GYM_THIS_WEEK),
    ).toMatchObject({
      mark: "watch",
      area: "gym",
      value: "1 session to go",
      context: "2 of 3 sessions · ends Sun 22 Nov",
      action: { kind: "area", area: "gym", label: "Open Gym" },
    });
    expect(
      lineNamed({ gymWeek: gymWeek(0) }, TO_WATCH, GYM_THIS_WEEK).value,
    ).toBe("3 sessions to go");
  });

  it("moves the gym week to Done once its target is reached", () => {
    const sources = { gymWeek: gymWeek(3) };

    expect(groupOf(listOf(sources), TO_WATCH)).toBeUndefined();
    expect(lineNamed(sources, DONE, GYM_THIS_WEEK)).toMatchObject({
      mark: "done",
      value: "3 of 3 sessions",
      chip: { text: GOAL_REACHED, tone: "ok" },
      context: "Ends Sun 22 Nov",
    });
  });

  it("lists the running of the week only below its goal, as what is missing and never as its total", () => {
    const line = lineNamed(
      {
        runningWeek: runningWeek(14_230),
        goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
      },
      TO_WATCH,
      RUNNING_THIS_WEEK,
    );

    expect(line).toMatchObject({
      area: "activity",
      value: "5.8 km to go",
      context: "Ends Sun 22 Nov",
      action: { kind: "area", area: "activity", label: "Open Activity" },
    });
    expect(`${line.value} ${line.context ?? ""}`).not.toMatch(/14\.2|of 20/);
  });

  it("leaves the running of the week out without a goal, with a goal of zero and once the goal is reached", () => {
    const reached = listOf({
      runningWeek: runningWeek(26_100),
      goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
    });

    expect(textsOf(reached).join(" ")).not.toMatch(/Running/);
    expect(
      groupOf(
        listOf({
          runningWeek: runningWeek(1000),
          goals: goalsSchema.parse({}),
        }),
        TO_WATCH,
      ),
    ).toBeUndefined();
    expect(
      groupOf(
        listOf({
          runningWeek: runningWeek(1000),
          goals: goalsSchema.parse({ weeklyRunningKm: 0 }),
        }),
        TO_WATCH,
      ),
    ).toBeUndefined();
  });

  it("takes the running goal as reached on the rounded distance that This week shows", () => {
    expect(
      groupOf(
        listOf({
          runningWeek: runningWeek(19_960),
          goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
        }),
        TO_WATCH,
      ),
    ).toBeUndefined();
  });

  it("lists a period goal of a plan from the first day, even at nothing, with its progress and its actions", () => {
    const goal = readingGoal(40);
    const line = lineNamed(
      { plans: plansOf(readingPlan(goal)) },
      TO_WATCH,
      "Weekly reading",
    );

    expect(line).toMatchObject({
      mark: "watch",
      area: "learning",
      value: "60 pages to go",
      context: "40 of 100 pages · ends Sun 22 Nov",
      action: { kind: "occurrence", occurrence: goal },
    });
    expect(line.chip).toBeUndefined();
    expect(
      lineNamed(
        { plans: plansOf(readingPlan(readingGoal(0))) },
        TO_WATCH,
        "Weekly reading",
      ).value,
    ).toBe("100 pages to go");
  });

  it("moves a period goal to Done at its target, with its percentage", () => {
    const reached = readingGoal(120, {
      state: "done",
      doneOn: YESTERDAY,
      resolvedBy: "automatic",
      actions: ["decline"],
    });
    const sources = { plans: plansOf(readingPlan(reached)) };

    expect(groupOf(listOf(sources), TO_WATCH)).toBeUndefined();
    expect(lineNamed(sources, DONE, "Weekly reading")).toMatchObject({
      mark: "done",
      value: "120 of 100 pages",
      chip: { text: "120 %", tone: "ok" },
      context: "Done on Tue 17 Nov",
      action: { kind: "occurrence", occurrence: reached },
    });
  });

  it("takes a goal at its target as reached before the plans settle it", () => {
    const sources = { plans: plansOf(readingPlan(readingGoal(100))) };

    expect(groupOf(listOf(sources), TO_WATCH)).toBeUndefined();
    expect(lineNamed(sources, DONE, "Weekly reading")).toMatchObject({
      mark: "done",
      markLabel: GOAL_REACHED,
      context: "Ends Sun 22 Nov",
    });
  });

  it("moves a declined period goal to Done with its cross and no percentage", () => {
    const declined = readingGoal(40, {
      state: "declined",
      resolvedBy: "manual",
      actions: ["reset"],
    });
    const line = lineNamed(
      { plans: plansOf(readingPlan(declined)) },
      DONE,
      "Weekly reading",
    );

    expect(line).toMatchObject({ mark: "declined", context: "Declined" });
    expect(line.chip).toBeUndefined();
  });

  it("says Ends today on the last day of a period and Ends tomorrow the day before", () => {
    const lastDay = { ...WEEK, to: TODAY, sessions: 2, target: 3 };
    const dayBefore = { ...WEEK, to: "2026-11-19", sessions: 2, target: 3 };

    expect(
      lineNamed({ gymWeek: lastDay }, TO_WATCH, GYM_THIS_WEEK).chip,
    ).toEqual({ text: ENDS_TODAY, tone: "warning" });
    expect(
      lineNamed({ gymWeek: dayBefore }, TO_WATCH, GYM_THIS_WEEK).chip,
    ).toEqual({ text: ENDS_TOMORROW, tone: "neutral" });
    expect(
      lineNamed({ gymWeek: gymWeek(2) }, TO_WATCH, GYM_THIS_WEEK).chip,
    ).toBeUndefined();
  });

  it("leaves the date out of the context on the day a line says Ends today or Ends tomorrow", () => {
    const lastDay = { ...WEEK, to: TODAY };
    const dayBefore = { ...WEEK, to: "2026-11-19" };
    const goals = goalsSchema.parse({ weeklyRunningKm: 20 });
    const endingToday = readingGoal(40, { windowEnd: TODAY });

    expect(
      lineNamed(
        { gymWeek: { ...lastDay, sessions: 2, target: 3 } },
        TO_WATCH,
        GYM_THIS_WEEK,
      ).context,
    ).toBe("2 of 3 sessions");
    expect(
      lineNamed(
        { gymWeek: { ...dayBefore, sessions: 2, target: 3 } },
        TO_WATCH,
        GYM_THIS_WEEK,
      ).context,
    ).toBe("2 of 3 sessions");
    expect(
      lineNamed(
        { runningWeek: { ...lastDay, distanceM: 14_230, runs: 2 }, goals },
        TO_WATCH,
        RUNNING_THIS_WEEK,
      ).context,
    ).toBeUndefined();
    expect(
      lineNamed(
        { plans: plansOf(readingPlan(endingToday)) },
        TO_WATCH,
        "Weekly reading",
      ),
    ).toMatchObject({
      chip: { text: ENDS_TODAY, tone: "warning" },
      context: "40 of 100 pages",
    });
  });

  it("keeps the date in the context while no chip says when the period ends", () => {
    const goals = goalsSchema.parse({ weeklyRunningKm: 20 });

    expect(
      lineNamed({ gymWeek: gymWeek(2) }, TO_WATCH, GYM_THIS_WEEK).context,
    ).toBe("2 of 3 sessions · ends Sun 22 Nov");
    expect(
      lineNamed(
        { runningWeek: runningWeek(14_230), goals },
        TO_WATCH,
        RUNNING_THIS_WEEK,
      ).context,
    ).toBe("Ends Sun 22 Nov");
    expect(
      lineNamed(
        { plans: plansOf(readingPlan(readingGoal(40))) },
        TO_WATCH,
        "Weekly reading",
      ).context,
    ).toBe("40 of 100 pages · ends Sun 22 Nov");
  });

  it("gives every watched line the share of its goal that is reached, for its progress track", () => {
    const lines = linesOf(
      {
        gymWeek: gymWeek(2),
        runningWeek: runningWeek(14_230),
        goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
        plans: plansOf(readingPlan(readingGoal(40))),
      },
      TO_WATCH,
    );

    expect(lines.map((line) => [line.name, line.progress])).toEqual([
      [GYM_THIS_WEEK, { fraction: 2 / 3, text: "2 of 3 sessions" }],
      [RUNNING_THIS_WEEK, { fraction: 0.71, text: "5.8 km to go" }],
      ["Weekly reading", { fraction: 0.4, text: "40 of 100 pages" }],
    ]);
  });

  it("gives a progress track to watched lines only", () => {
    const groups = listOf({
      day: dayResponse(TODAY, { mood: 4 }),
      planDay: planDay([VACUUM, DECLINED]),
      gymWeek: gymWeek(3),
      plans: plansOf(
        readingPlan(readingGoal(120, { state: "done", doneOn: YESTERDAY })),
      ),
    });

    expect(
      groups
        .flatMap((group) => group.lines)
        .filter((line) => line.progress !== undefined),
    ).toEqual([]);
  });

  it("keeps a period goal to watch on its last day, once, and not among what is to do", () => {
    const lastDay = readingGoal(40, {
      dueOn: TODAY,
      plannedOn: TODAY,
      shownOn: TODAY,
      windowStart: "2026-11-12",
      windowEnd: TODAY,
    });
    const sources = {
      day: dayResponse(TODAY, EVERYTHING_LOGGED),
      planDay: planDay([lastDay]),
      plans: plansOf(readingPlan(lastDay)),
    };

    expect(groupOf(listOf(sources), TO_DO_TODAY)).toBeUndefined();
    expect(namesOf(linesOf(sources, TO_WATCH))).toEqual(["Weekly reading"]);
    expect(lineNamed(sources, TO_WATCH, "Weekly reading").chip).toEqual({
      text: ENDS_TODAY,
      tone: "warning",
    });
  });

  it("orders what is watched by the end of its period", () => {
    const monthly = readingGoal(40, {
      planId: 6,
      title: "Monthly books",
      dueOn: "2026-11-30",
      windowStart: "2026-11-01",
      windowEnd: "2026-11-30",
    });
    const endingSoon = readingGoal(10, {
      planId: 7,
      title: "Early goal",
      dueOn: "2026-11-19",
      windowEnd: "2026-11-19",
    });

    expect(
      namesOf(
        linesOf(
          {
            gymWeek: gymWeek(1),
            runningWeek: runningWeek(5000),
            goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
            plans: plansOf(
              plan({ id: 6, category: "reading", current: monthly }),
              plan({ id: 7, category: "reading", current: endingSoon }),
            ),
          },
          TO_WATCH,
        ),
      ),
    ).toEqual([
      "Early goal",
      GYM_THIS_WEEK,
      RUNNING_THIS_WEEK,
      "Monthly books",
    ]);
  });

  it("does not watch the goal of a paused plan, nor a week that does not hold today", () => {
    const paused = readingGoalPlan({ status: "paused", pausedOn: YESTERDAY });
    const lastWeek = { ...WEEK, from: "2026-11-09", to: "2026-11-15" };

    expect(
      groupOf(
        listOf({
          plans: plansOf(paused),
          gymWeek: { ...lastWeek, sessions: 1, target: 3 },
          runningWeek: { ...lastWeek, distanceM: 1000, runs: 1 },
          goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
        }),
        TO_WATCH,
      ),
    ).toBeUndefined();
  });

  it("is absent on another day than today", () => {
    const groups = listOf({
      day: dayResponse(YESTERDAY),
      gymWeek: gymWeek(1),
      runningWeek: runningWeek(5000),
      goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
      plans: plansOf(readingPlan(readingGoal(40))),
    });

    expect(groups.map((group) => group.title)).toEqual([TO_DO]);
  });

  it("shows the missed period goal of a past day among what was to do, flagged", () => {
    const missed = readingGoal(40, {
      dueOn: YESTERDAY,
      plannedOn: YESTERDAY,
      shownOn: YESTERDAY,
      windowEnd: YESTERDAY,
      state: "missed",
      resolvedBy: "automatic",
      actions: ["done"],
    });

    expect(
      lineNamed(
        {
          day: dayResponse(YESTERDAY),
          planDay: planDay([missed], { date: YESTERDAY }),
        },
        TO_DO,
        "Weekly reading",
      ),
    ).toMatchObject({
      mark: "missed",
      value: "40 of 100 pages",
      flagged: true,
    });
  });
});

describe("Done", () => {
  it("lists the plans done and declined that day with the actions they allow", () => {
    const done = planOccurrence({
      state: "done",
      doneOn: TODAY,
      resolvedBy: "manual",
      actions: ["reset"],
    });
    const sources = { planDay: planDay([done, DECLINED]) };

    expect(lineNamed(sources, DONE, "Vacuum")).toMatchObject({
      mark: "done",
      value: "Any time of the day",
      context: "Done on Wed 18 Nov",
      action: { kind: "occurrence", occurrence: done },
    });
    expect(lineNamed(sources, DONE, "Tidy the room")).toMatchObject({
      mark: "declined",
      context: "Declined",
      action: { kind: "occurrence", occurrence: DECLINED },
    });
    expect(namesOf(linesOf(sources, TO_DO_TODAY))).not.toContain("Vacuum");
  });

  it("keeps a plan declined that day under Done with Undo, even when its own date is later", () => {
    const declinedOverdue = planOccurrence({
      planId: 2,
      title: "Change the sheets",
      dueOn: "2026-12-01",
      state: "declined",
      declinedOn: TODAY,
      resolvedBy: "manual",
      actions: ["done", "reset"],
    });
    const sources = { planDay: planDay([declinedOverdue]) };

    expect(lineNamed(sources, DONE, "Change the sheets")).toMatchObject({
      mark: "declined",
      markLabel: "Declined",
      context: "Declined",
      action: { kind: "occurrence", occurrence: declinedOverdue },
    });
    expect(namesOf(linesOf(sources, TO_DO_TODAY))).not.toContain(
      "Change the sheets",
    );
    expect(
      lineNamed(sources, DONE, "Change the sheets").flagged,
    ).toBeUndefined();
  });

  it("lists the plans, then the goals reached, then what was logged in the order drinks, outing, run, workout, learning, mood", () => {
    const reached = readingGoal(120, { state: "done", doneOn: YESTERDAY });
    const lines = linesOf(
      {
        day: dayResponse(TODAY, {
          ...EVERYTHING_LOGGED,
          outings: [{ description: "Museum of fine arts" }],
        }),
        planDay: planDay([DECLINED]),
        plans: plansOf(readingPlan(reached)),
        gymWeek: gymWeek(3),
        runs: [MORNING_RUN],
        learning: learningDay(2, 30),
        gym: gymDay(),
      },
      DONE,
    );

    expect(namesOf(lines)).toEqual([
      "Tidy the room",
      GYM_THIS_WEEK,
      "Weekly reading",
      "Drinks",
      "Outing",
      "Run",
      "Workout",
      "Learning",
      "Mood and energy",
    ]);
  });

  it("gives every logged section a line that edits it in the entry panel", () => {
    const sources = {
      day: dayResponse(TODAY, {
        drinks: [
          { type: "water", quantity: 10 },
          { type: "coffee", quantity: 4 },
        ],
        outings: [
          {
            description: "Museum of fine arts",
            start: "10:45",
            end: "12:45",
            people: ["Ines"],
          },
        ],
        mood: 4,
        energy: 3,
      }),
      learning: learningDay(2, 30),
      gym: gymDay(),
    };

    expect(
      linesOf(sources, DONE).map((line) => [
        line.name,
        line.areaLabel,
        line.value,
        line.context,
        line.action,
      ]),
    ).toEqual([
      [
        "Drinks",
        "Drinks",
        "No alcohol",
        "Water 2.5 L · coffee 4 cups",
        { kind: "edit", section: "drinks", label: "Edit drinks" },
      ],
      [
        "Outing",
        "Social",
        "Museum of fine arts",
        "10:45 to 12:45 · with Ines",
        { kind: "edit", section: "outings", label: "Edit outings" },
      ],
      [
        "Workout",
        "Gym",
        "Core and legs",
        "19:15 · 9 sets · 20 min",
        { kind: "edit", section: "gym", label: "Edit workouts" },
      ],
      [
        "Learning",
        "Learning",
        "2 episodes in English",
        "30 pages",
        { kind: "edit", section: "learning", label: "Edit learning" },
      ],
      [
        "Mood and energy",
        "Day",
        "Mood 4/5 · Energy 3/5",
        undefined,
        { kind: "edit", section: "scores", label: "Edit mood and energy" },
      ],
    ]);
  });

  it("names several outings and several workouts in the plural", () => {
    const workout = typicalWorkout();
    const lines = linesOf(
      {
        day: dayResponse(TODAY, {
          outings: [{ description: "Lunch" }, { description: "Dinner" }],
        }),
        gym: {
          date: TODAY,
          workouts: [workout, { ...workout, id: 2 }],
          summary: { workouts: 2, exercises: 3, sets: 18, session: true },
        },
      },
      DONE,
    );

    expect(lines.map((line) => [line.name, line.value])).toEqual([
      ["Outings", "2 outings"],
      ["Workouts", "2 workouts"],
    ]);
  });

  it("shows the run of the day on a line of its own, which opens Activity", () => {
    expect(lineNamed({ runs: [MORNING_RUN] }, DONE, "Run")).toMatchObject({
      mark: "done",
      area: "activity",
      value: "10 km · 5:26 /km",
      context: "09:30 to 10:24",
      action: { kind: "area", area: "activity", label: "Open Activity" },
    });
    expect(
      lineNamed(
        { runs: [MORNING_RUN, garminRun(72, TODAY, 3000)] },
        DONE,
        "2 runs",
      ).value,
    ).toBe("13 km · 7:34 /km");
  });

  it("writes the run on the running plan done that day, and not on a second line", () => {
    const sources = {
      planDay: planDay([LONG_RUN_DONE]),
      runs: [MORNING_RUN],
    };

    expect(namesOf(linesOf(sources, DONE))).toEqual(["Long run"]);
    expect(lineNamed(sources, DONE, "Long run")).toMatchObject({
      mark: "done",
      area: "activity",
      value: "10 km · 5:26 /km",
      context: "09:30 to 10:24 · plan of 8 km or more",
      action: { kind: "occurrence", occurrence: LONG_RUN_DONE },
    });
  });

  it("keeps the plan of a running plan done that day as it is when the watch gave no run", () => {
    expect(
      lineNamed({ planDay: planDay([LONG_RUN_DONE]) }, DONE, "Long run"),
    ).toMatchObject({
      value: "8 km or more",
      context: "Done on Wed 18 Nov",
    });
  });

  it("marks a record set that day as a chip on the run, or on the plan that carries it", () => {
    const records = {
      longestRun: { activityId: 71, date: TODAY, distanceM: 10_000 },
      bestSleep: { date: TODAY, score: 91 },
      longestStreak: { days: 40 },
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    };

    expect(
      lineNamed({ runs: [MORNING_RUN], records }, DONE, "Run").chip,
    ).toEqual({ text: LONGEST_RUN, tone: "ok" });
    expect(
      lineNamed(
        { planDay: planDay([LONG_RUN_DONE]), runs: [MORNING_RUN], records },
        DONE,
        "Long run",
      ).chip,
    ).toEqual({ text: LONGEST_RUN, tone: "ok" });
    expect(namesOf(linesOf({ runs: [MORNING_RUN], records }, DONE))).toEqual([
      "Run",
    ]);
  });

  it("puts no record chip on a run when the record is of another day or of another run", () => {
    const earlier = {
      longestRun: { activityId: 12, date: "2026-10-04", distanceM: 15_000 },
      bestSleep: null,
      longestStreak: null,
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    };
    const otherRun = {
      ...earlier,
      longestRun: { activityId: 99, date: TODAY, distanceM: 15_000 },
    };

    expect(
      lineNamed({ runs: [MORNING_RUN], records: earlier }, DONE, "Run").chip,
    ).toBeUndefined();
    expect(
      lineNamed({ runs: [MORNING_RUN], records: otherRun }, DONE, "Run").chip,
    ).toBeUndefined();
  });
});

describe("what the top of Today and This week already show", () => {
  const groups = listOf({
    day: dayResponse(TODAY, {
      ...EVERYTHING_LOGGED,
      drinks: [
        { type: "beer", sizeMl: 330, quantity: 2 },
        { type: "water", quantity: 4 },
      ],
    }),
    planDay: planDay([VACUUM, LONG_RUN_DONE], { next: GYM_NEXT }),
    plans: plansOf(readingPlan(readingGoal(40))),
    gymWeek: gymWeek(2),
    runningWeek: runningWeek(14_230),
    goals: goalsSchema.parse({
      weeklyRunningKm: 20,
      weeklyDrinkLimit: 7,
      targetWeightKg: 75,
    }),
    runs: [MORNING_RUN],
    learning: learningDay(2, 30),
    gym: gymDay(),
    records: {
      longestRun: { activityId: 71, date: TODAY, distanceM: 10_000 },
      bestSleep: { date: TODAY, score: 91 },
      longestStreak: { days: 40 },
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    },
  });
  const texts = textsOf(groups).join(" | ");

  it("is never repeated: no weight, no weekly running total, no weekly alcohol count", () => {
    expect(texts).not.toMatch(/82\.45|\bkg\b/);
    expect(texts).not.toMatch(/14\.2|of 20 km/);
    expect(texts).not.toMatch(/of 7|max|alcohol-free/i);
  });

  it("has no line for the weight once it is logged, for sleep, steps, the heart, the streak or the milestone", () => {
    const names = groups.flatMap((group) => namesOf(group.lines));

    expect(names).toEqual([
      "Vacuum",
      "Next: Home routine",
      GYM_THIS_WEEK,
      RUNNING_THIS_WEEK,
      "Weekly reading",
      "Long run",
      "Drinks",
      "Workout",
      "Learning",
      "Mood and energy",
    ]);
    expect(texts).not.toMatch(/sleep|steps|bpm|streak|milestone|score/i);
  });

  it("shows a record only as a chip, never as a line", () => {
    expect(texts).not.toMatch(/Best sleep|Longest logging streak/);
    expect(groups.flatMap((group) => namesOf(group.lines))).not.toContain(
      LONGEST_RUN,
    );
  });
});
