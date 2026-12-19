import {
  goalsSchema,
  type DayInput,
  type GymDayResponse,
  type GymWeek,
  type LearningDayResponse,
  type PlanDayResponse,
  type PlanOccurrence,
  type PlanPeriod,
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
  planOccurrence,
  planPeriod,
  readingGoalPlan,
  timeOfTheWeek,
  vacuumPlan,
} from "../plans/plan-samples";
import { dayList, type DayListSources } from "./day-list";
import { type DayLine, type DayListGroup } from "./day-list-model";
import { englishWording } from "../../style";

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
    periods: [],
    next: null,
    ...overrides,
  };
}

function periodsDay(
  periods: readonly PlanPeriod[],
  overrides: Partial<PlanDayResponse> = {},
): PlanDayResponse {
  return planDay([], { periods: [...periods], ...overrides });
}

function gymWeek(sessions: number, target = 3): GymWeek {
  return { ...WEEK, sessions, target };
}

function runningWeek(distanceM: number): RunningWeek {
  return { ...WEEK, distanceM, runs: 2 };
}

function readingGoal(
  amount: number,
  overrides: Partial<PlanOccurrence> = {},
): PlanOccurrence {
  const result = readingGoalPlan().next ?? planOccurrence();
  return {
    ...result,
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

function standingOf(state: PlanOccurrence["state"]): PlanPeriod["standing"] {
  return state === "planned" || state === "postponed" ? "open" : state;
}

function readingPeriod(result: PlanOccurrence): PlanPeriod {
  return planPeriod({
    planId: result.planId,
    category: result.category,
    title: result.title,
    from: result.windowStart,
    to: result.windowEnd,
    unit: "pages",
    target: result.goal?.target ?? 0,
    amount: result.goal?.amount ?? 0,
    percent: result.goal?.percent ?? 0,
    declined: result.state === "declined" ? 1 : 0,
    missed: result.state === "missed" ? 1 : 0,
    standing: standingOf(result.state),
    reachedOn: result.state === "done" ? result.doneOn : null,
    toActOn: result,
  });
}

function reading(result: PlanOccurrence): PlanDayResponse {
  return periodsDay([readingPeriod(result)]);
}

function listOf(
  sources: Partial<DayListSources> = {},
): readonly DayListGroup[] {
  const list = dayList(
    {
      day: dayResponse(TODAY),
      today: TODAY,
      ...sources,
    },
    englishWording,
  );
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
    expect(
      dayList({ day: undefined, today: TODAY }, englishWording),
    ).toBeNull();
    expect(
      dayList({ day: dayResponse(TODAY), today: undefined }, englishWording),
    ).toBeNull();
  });

  it("holds only the groups that have a line, in the order to do, to watch, done", () => {
    expect(listOf().map((group) => group.title)).toEqual(["To do today"]);
    expect(
      listOf({
        day: dayResponse(TODAY, { mood: 4 }),
        gymWeek: gymWeek(1),
      }).map((group) => [group.key, group.title]),
    ).toEqual([
      ["todo", "To do today"],
      ["watch", "To watch"],
      ["done", "Done"],
    ]);
  });

  it("says that nothing is there in the words of today or of another day", () => {
    expect(
      dayList({ day: dayResponse(TODAY), today: TODAY }, englishWording)
        ?.emptyNote,
    ).toBe("Nothing to do, to watch or done today");
    expect(
      dayList({ day: dayResponse(YESTERDAY), today: TODAY }, englishWording)
        ?.emptyNote,
    ).toBe("Nothing was planned or logged that day");
  });
});

describe("To do today", () => {
  it("lists the open routines as the API orders them, then what is asked every day, then the next routine", () => {
    const [todo] = listOf({
      planDay: planDay([VACUUM, GYM_NEXT], {
        next: LONG_RUN_NEXT,
      }),
    });

    expect(namesOf(todo?.lines ?? [])).toEqual([
      "Vacuum",
      "Home routine",
      "Weight",
      "Drinks",
      "Mood and energy",
      "Next: Long run",
    ]);
    expect(todo?.count).toBe(5);
  });

  it("gives a routine of the day its area, its time and its actions, without a flag or a chip", () => {
    const line = lineNamed(
      { planDay: planDay([VACUUM, GYM_NEXT]) },
      "To do today",
      "Vacuum",
    );

    expect(line).toMatchObject({
      mark: "planned",
      area: "home",
      areaLabel: "Home",
      value: "Any time of the day",
      action: { kind: "occurrence", occurrence: VACUUM },
    });
    expect(line.context).toBeUndefined();
    expect(line.flagged).toBeUndefined();
    expect(line.chip).toBeUndefined();
    expect(
      lineNamed(
        { planDay: planDay([VACUUM, GYM_NEXT]) },
        "To do today",
        "Home routine",
      ),
    ).toMatchObject({ area: "gym", areaLabel: "Gym", value: "18:30–19:30" });
  });

  it("files a routine of the category Other under Other, in the neutral colour", () => {
    const other = planOccurrence({
      planId: 9,
      category: "other",
      title: "Call the family",
    });

    expect(
      lineNamed(
        { planDay: planDay([other]) },
        "To do today",
        "Call the family",
      ),
    ).toMatchObject({ area: "neutral", areaLabel: "Other" });
  });

  it("keeps a postponed routine to do, with the day it comes from", () => {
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
      lineNamed({ planDay: planDay([postponed]) }, "To do today", "Clean"),
    ).toMatchObject({
      mark: "postponed",
      context: "Postponed from Mon 16 Nov",
    });
  });

  it("gives no action to a routine that allows none", () => {
    const fixed = planOccurrence({
      actions: [],
      doneWithin: null,
      postponeWithin: null,
    });

    expect(
      lineNamed({ planDay: planDay([fixed]) }, "To do today", "Vacuum").action,
    ).toBeUndefined();
  });

  it("asks for the weight while none is logged, and again while it is only estimated", () => {
    expect(lineNamed({}, "To do today", "Weight")).toMatchObject({
      mark: "planned",
      area: "body",
      value: "Not logged",
      action: { kind: "log", section: "body", label: "Log weight" },
    });
    expect(
      lineNamed(
        {
          day: dayResponse(TODAY, { weightKg: 100.8, weightEstimated: true }),
        },
        "To do today",
        "Weight",
      ).value,
    ).toBe("Estimated");
    expect(
      namesOf(
        linesOf(
          { day: dayResponse(TODAY, { weightKg: 82.45 }) },
          "To do today",
        ),
      ),
    ).toEqual(["Drinks", "Mood and energy"]);
  });

  it("asks for the drinks while the day has no serving of any kind", () => {
    expect(lineNamed({}, "To do today", "Drinks")).toMatchObject({
      area: "drinks",
      value: "Not logged",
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
          "To do today",
        ),
      ),
    ).toEqual(["Weight", "Mood and energy"]);
  });

  it("asks for mood and energy while both are empty", () => {
    expect(lineNamed({}, "To do today", "Mood and energy")).toMatchObject({
      area: "neutral",
      areaLabel: "Day",
      action: { kind: "log", section: "scores" },
    });
    expect(
      namesOf(
        linesOf({ day: dayResponse(TODAY, { energy: 3 }) }, "To do today"),
      ),
    ).toEqual(["Weight", "Drinks"]);
  });

  it("never asks for an outing, a workout or learning", () => {
    expect(namesOf(linesOf({}, "To do today"))).toEqual([
      "Weight",
      "Drinks",
      "Mood and energy",
    ]);
  });

  it("names the next routine with its day and time, uncounted, leading to all the routines", () => {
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
      "To do today",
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
        "To do today",
      )?.count,
    ).toBe(0);
  });

  it("gives the date of a next routine that is further away, with its distance when it has one", () => {
    const line = lineNamed(
      { planDay: planDay([], { next: LONG_RUN_NEXT }) },
      "To do today",
      "Next: Long run",
    );

    expect(line.value).toBe("Sun 22 Nov, 8 km or more");
    expect(line.context).toBeUndefined();
  });

  it("is titled To do on another day, without the next routine", () => {
    const groups = listOf({
      day: dayResponse(YESTERDAY),
      planDay: planDay([], { date: YESTERDAY, next: LONG_RUN_NEXT }),
    });

    expect(groups.map((group) => group.title)).toEqual(["To do"]);
    expect(namesOf(groups[0]?.lines ?? [])).toEqual([
      "Weight",
      "Drinks",
      "Mood and energy",
    ]);
  });

  it("keeps a missed routine of another day to do, flagged", () => {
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
        "To do",
        "Vacuum",
      ),
    ).toMatchObject({ mark: "missed", flagged: true, context: "Missed" });
  });

  it("leaves a time of a frequency that is still open to the group To watch", () => {
    const sources = {
      day: dayResponse(TODAY, EVERYTHING_LOGGED),
      planDay: periodsDay([planPeriod()]),
    };

    expect(groupOf(listOf(sources), "To do today")).toBeUndefined();
    expect(namesOf(linesOf(sources, "To watch"))).toEqual(["Stretching"]);
  });

  it("shows the missed period of a frequency on its last day among what was to do, flagged", () => {
    const missed = planPeriod({
      to: YESTERDAY,
      amount: 1,
      missed: 2,
      standing: "missed",
      toActOn: null,
    });

    expect(
      lineNamed(
        {
          day: dayResponse(YESTERDAY),
          planDay: periodsDay([missed], { date: YESTERDAY }),
        },
        "To do",
        "Stretching",
      ),
    ).toMatchObject({
      mark: "missed",
      markLabel: "Missed",
      areaLabel: "Other",
      value: "1 of 3 times",
      flagged: true,
      context: "Missed",
    });
  });

  it("ignores the routines of another day than the one shown", () => {
    expect(
      namesOf(
        linesOf(
          { planDay: planDay([VACUUM], { date: YESTERDAY }) },
          "To do today",
        ),
      ),
    ).toEqual(["Weight", "Drinks", "Mood and energy"]);
  });
});

describe("To watch", () => {
  it("lists the gym week below its target with what is missing and when it ends", () => {
    expect(
      lineNamed({ gymWeek: gymWeek(2) }, "To watch", "Gym this week"),
    ).toMatchObject({
      mark: "watch",
      area: "gym",
      value: "1 session to go",
      context: "2 of 3 sessions · ends Sun 22 Nov",
      action: { kind: "area", area: "gym", label: "Open Gym" },
    });
    expect(
      lineNamed({ gymWeek: gymWeek(0) }, "To watch", "Gym this week").value,
    ).toBe("3 sessions to go");
  });

  it("moves the gym week to Done once its target is reached", () => {
    const sources = { gymWeek: gymWeek(3) };

    expect(groupOf(listOf(sources), "To watch")).toBeUndefined();
    expect(lineNamed(sources, "Done", "Gym this week")).toMatchObject({
      mark: "done",
      value: "3 of 3 sessions",
      chip: { text: "Goal reached", tone: "ok" },
      context: "Ends Sun 22 Nov",
    });
  });

  it("lists the running of the week only below its goal, as what is missing and never as its total", () => {
    const line = lineNamed(
      {
        runningWeek: runningWeek(14_230),
        goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
      },
      "To watch",
      "Running this week",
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
        "To watch",
      ),
    ).toBeUndefined();
    expect(
      groupOf(
        listOf({
          runningWeek: runningWeek(1000),
          goals: goalsSchema.parse({ weeklyRunningKm: 0 }),
        }),
        "To watch",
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
        "To watch",
      ),
    ).toBeUndefined();
  });

  it("lists the period of a frequency counted in times with what is left, its progress and the time to act on", () => {
    const period = planPeriod();
    const line = lineNamed(
      { planDay: periodsDay([period]) },
      "To watch",
      "Stretching",
    );

    expect(line).toMatchObject({
      mark: "watch",
      area: "neutral",
      areaLabel: "Other",
      value: "2 times to go",
      context: "1 of 3 times · ends Sun 22 Nov",
      progress: { fraction: 1 / 3, text: "1 of 3 times" },
      action: { kind: "occurrence", occurrence: period.toActOn },
    });
    expect(line.chip).toBeUndefined();
  });

  it("counts a declined and a missed time out of what is left of a period", () => {
    const period = planPeriod({ target: 4, amount: 1, declined: 1, missed: 1 });

    expect(
      lineNamed({ planDay: periodsDay([period]) }, "To watch", "Stretching"),
    ).toMatchObject({
      value: "1 time to go",
      context: "1 of 4 times · ends Sun 22 Nov",
    });
  });

  it("moves a period counted in times to Done once no time is open, as reached only when every time was done", () => {
    const complete = planPeriod({
      amount: 3,
      percent: 100,
      standing: "done",
      reachedOn: TODAY,
      toActOn: null,
    });
    const partly = planPeriod({
      amount: 2,
      percent: 66,
      declined: 1,
      standing: "done",
      toActOn: null,
    });
    const reached = lineNamed(
      { planDay: periodsDay([complete]) },
      "Done",
      "Stretching",
    );
    const kept = lineNamed(
      { planDay: periodsDay([partly]) },
      "Done",
      "Stretching",
    );

    expect(
      groupOf(listOf({ planDay: periodsDay([complete]) }), "To watch"),
    ).toBe(undefined);
    expect(reached).toMatchObject({
      mark: "done",
      markLabel: "Goal reached",
      value: "3 of 3 times",
      chip: { text: "Goal reached", tone: "ok" },
      context: "Ends Sun 22 Nov",
    });
    expect(reached.action).toBeUndefined();
    expect(kept).toMatchObject({
      mark: "done",
      markLabel: "2 of 3 times",
      value: "2 of 3 times",
    });
    expect(kept.chip).toBeUndefined();
  });

  it("shows a reached period once, on the day of the time that reached it, with that time's actions and no second line", () => {
    const lastTime = timeOfTheWeek({
      planId: 7,
      category: "other",
      title: "Stretching",
      dueOn: "2026-11-18",
      state: "done",
      doneOn: TODAY,
      resolvedBy: "manual",
      actions: ["decline", "reset"],
    });
    const reached = planPeriod({
      amount: 3,
      percent: 100,
      standing: "done",
      reachedOn: TODAY,
      toActOn: null,
    });
    const sources = { planDay: planDay([lastTime], { periods: [reached] }) };

    expect(namesOf(linesOf(sources, "Done"))).toEqual(["Stretching"]);
    expect(lineNamed(sources, "Done", "Stretching")).toMatchObject({
      mark: "done",
      markLabel: "Goal reached",
      value: "3 of 3 times",
      chip: { text: "Goal reached", tone: "ok" },
      action: { kind: "occurrence", occurrence: lastTime },
    });
    expect(
      textsOf(listOf(sources)).filter((text) => text === "Stretching"),
    ).toHaveLength(1);
  });

  it("does not show a reached period on the following days of its period, and shows it on the day it was reached", () => {
    const times = planPeriod({
      amount: 3,
      percent: 100,
      standing: "done",
      reachedOn: YESTERDAY,
      toActOn: null,
    });
    const pages = readingPeriod(
      readingGoal(120, { state: "done", doneOn: YESTERDAY }),
    );
    const onToday = listOf({
      day: dayResponse(TODAY, EVERYTHING_LOGGED),
      planDay: periodsDay([times, pages]),
    });
    const onTheDay = linesOf(
      {
        day: dayResponse(YESTERDAY, EVERYTHING_LOGGED),
        planDay: periodsDay([times, pages], { date: YESTERDAY }),
      },
      "Done",
    );

    const routines = new Set(["Stretching", "Weekly reading"]);
    expect(
      onToday
        .flatMap((group) => namesOf(group.lines))
        .filter((name) => routines.has(name)),
    ).toEqual([]);
    expect(
      onTheDay
        .filter((line) => routines.has(line.name))
        .map((line) => [line.name, line.value]),
    ).toEqual([
      ["Weekly reading", "120 of 100 pages"],
      ["Stretching", "3 of 3 times"],
    ]);
  });

  it("keeps one line, in To watch, for a period still open when one of its times was done that day", () => {
    const doneToday = timeOfTheWeek({
      planId: 7,
      category: "other",
      title: "Stretching",
      dueOn: "2026-11-16",
      state: "done",
      doneOn: TODAY,
      resolvedBy: "manual",
      actions: ["decline", "reset"],
    });
    const period = planPeriod({ amount: 2, percent: 66 });
    const groups = listOf({
      day: dayResponse(TODAY, EVERYTHING_LOGGED),
      planDay: planDay([doneToday], { periods: [period] }),
    });

    expect(
      groups.map((group) => [
        group.title,
        namesOf(group.lines).filter((name) => name === "Stretching"),
      ]),
    ).toEqual([
      ["To watch", ["Stretching"]],
      ["Done", []],
    ]);
    expect(
      lineNamed(
        { planDay: planDay([doneToday], { periods: [period] }) },
        "To watch",
        "Stretching",
      ),
    ).toMatchObject({
      value: "1 time to go",
      action: { kind: "occurrence", occurrence: period.toActOn },
    });
  });

  it("moves a period whose times were all declined to Done, with its cross", () => {
    const declined = planPeriod({
      amount: 0,
      percent: 0,
      declined: 3,
      standing: "declined",
      toActOn: null,
    });
    const line = lineNamed(
      { planDay: periodsDay([declined]) },
      "Done",
      "Stretching",
    );

    expect(line).toMatchObject({
      mark: "declined",
      markLabel: "Declined",
      value: "0 of 3 times",
      context: "Declined",
    });
    expect(line.flagged).toBeUndefined();
  });

  it("lists a period counted in an amount from the first day, even at nothing, with its progress and its actions", () => {
    const goal = readingGoal(40);
    const line = lineNamed(
      { planDay: reading(goal) },
      "To watch",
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
        { planDay: reading(readingGoal(0)) },
        "To watch",
        "Weekly reading",
      ).value,
    ).toBe("100 pages to go");
  });

  it("moves a period counted in an amount to Done at its target, with its percentage", () => {
    const reached = readingGoal(120, {
      state: "done",
      doneOn: TODAY,
      resolvedBy: "automatic",
      actions: ["decline"],
    });
    const sources = { planDay: reading(reached) };

    expect(groupOf(listOf(sources), "To watch")).toBeUndefined();
    expect(lineNamed(sources, "Done", "Weekly reading")).toMatchObject({
      mark: "done",
      value: "120 of 100 pages",
      chip: { text: "120 %", tone: "ok" },
      context: "Done on Wed 18 Nov",
      action: { kind: "occurrence", occurrence: reached },
    });
  });

  it("takes an amount at its target as reached before the routines settle it", () => {
    const sources = { planDay: reading(readingGoal(100)) };

    expect(groupOf(listOf(sources), "To watch")).toBeUndefined();
    expect(lineNamed(sources, "Done", "Weekly reading")).toMatchObject({
      mark: "done",
      markLabel: "Goal reached",
      context: "Ends Sun 22 Nov",
    });
  });

  it("moves a declined period counted in an amount to Done with its cross and no percentage", () => {
    const declined = readingGoal(40, {
      state: "declined",
      resolvedBy: "manual",
      actions: ["reset"],
    });
    const line = lineNamed(
      { planDay: reading(declined) },
      "Done",
      "Weekly reading",
    );

    expect(line).toMatchObject({ mark: "declined", context: "Declined" });
    expect(line.chip).toBeUndefined();
  });

  it("says Ends today on the last day of a period and Ends tomorrow the day before", () => {
    const lastDay = { ...WEEK, to: TODAY, sessions: 2, target: 3 };
    const dayBefore = { ...WEEK, to: "2026-11-19", sessions: 2, target: 3 };

    expect(
      lineNamed({ gymWeek: lastDay }, "To watch", "Gym this week").chip,
    ).toEqual({ text: "Ends today", tone: "warning" });
    expect(
      lineNamed({ gymWeek: dayBefore }, "To watch", "Gym this week").chip,
    ).toEqual({ text: "Ends tomorrow", tone: "neutral" });
    expect(
      lineNamed({ gymWeek: gymWeek(2) }, "To watch", "Gym this week").chip,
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
        "To watch",
        "Gym this week",
      ).context,
    ).toBe("2 of 3 sessions");
    expect(
      lineNamed(
        { gymWeek: { ...dayBefore, sessions: 2, target: 3 } },
        "To watch",
        "Gym this week",
      ).context,
    ).toBe("2 of 3 sessions");
    expect(
      lineNamed(
        { runningWeek: { ...lastDay, distanceM: 14_230, runs: 2 }, goals },
        "To watch",
        "Running this week",
      ).context,
    ).toBeUndefined();
    expect(
      lineNamed(
        { planDay: reading(endingToday) },
        "To watch",
        "Weekly reading",
      ),
    ).toMatchObject({
      chip: { text: "Ends today", tone: "warning" },
      context: "40 of 100 pages",
    });
    expect(
      lineNamed(
        { planDay: periodsDay([planPeriod({ to: TODAY })]) },
        "To watch",
        "Stretching",
      ),
    ).toMatchObject({
      chip: { text: "Ends today", tone: "warning" },
      context: "1 of 3 times",
    });
  });

  it("keeps the date in the context while no chip says when the period ends", () => {
    const goals = goalsSchema.parse({ weeklyRunningKm: 20 });

    expect(
      lineNamed({ gymWeek: gymWeek(2) }, "To watch", "Gym this week").context,
    ).toBe("2 of 3 sessions · ends Sun 22 Nov");
    expect(
      lineNamed(
        { runningWeek: runningWeek(14_230), goals },
        "To watch",
        "Running this week",
      ).context,
    ).toBe("Ends Sun 22 Nov");
    expect(
      lineNamed(
        { planDay: reading(readingGoal(40)) },
        "To watch",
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
        planDay: periodsDay([planPeriod(), readingPeriod(readingGoal(40))]),
      },
      "To watch",
    );

    expect(lines.map((line) => [line.name, line.progress])).toEqual([
      ["Gym this week", { fraction: 2 / 3, text: "2 of 3 sessions" }],
      ["Stretching", { fraction: 1 / 3, text: "1 of 3 times" }],
      ["Running this week", { fraction: 0.71, text: "5.8 km to go" }],
      ["Weekly reading", { fraction: 0.4, text: "40 of 100 pages" }],
    ]);
  });

  it("gives a progress track to watched lines only", () => {
    const groups = listOf({
      day: dayResponse(TODAY, { mood: 4 }),
      planDay: planDay([VACUUM, DECLINED], {
        periods: [
          readingPeriod(readingGoal(120, { state: "done", doneOn: TODAY })),
          planPeriod({
            amount: 3,
            standing: "done",
            reachedOn: TODAY,
            toActOn: null,
          }),
        ],
      }),
      gymWeek: gymWeek(3),
    });

    expect(
      groups
        .flatMap((group) => group.lines)
        .filter((line) => line.progress !== undefined),
    ).toEqual([]);
  });

  it("keeps a period counted in an amount to watch on its last day, once, and not among what is to do", () => {
    const lastDay = readingGoal(40, {
      dueOn: TODAY,
      plannedOn: TODAY,
      shownOn: TODAY,
      windowStart: "2026-11-12",
      windowEnd: TODAY,
    });
    const sources = {
      day: dayResponse(TODAY, EVERYTHING_LOGGED),
      planDay: planDay([lastDay], { periods: [readingPeriod(lastDay)] }),
    };

    expect(groupOf(listOf(sources), "To do today")).toBeUndefined();
    expect(namesOf(linesOf(sources, "To watch"))).toEqual(["Weekly reading"]);
    expect(lineNamed(sources, "To watch", "Weekly reading").chip).toEqual({
      text: "Ends today",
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
            planDay: periodsDay([
              readingPeriod(monthly),
              readingPeriod(endingSoon),
            ]),
          },
          "To watch",
        ),
      ),
    ).toEqual([
      "Early goal",
      "Gym this week",
      "Running this week",
      "Monthly books",
    ]);
  });

  it("does not watch a week that does not hold today", () => {
    const lastWeek = { ...WEEK, from: "2026-11-09", to: "2026-11-15" };

    expect(
      groupOf(
        listOf({
          gymWeek: { ...lastWeek, sessions: 1, target: 3 },
          runningWeek: { ...lastWeek, distanceM: 1000, runs: 1 },
          goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
        }),
        "To watch",
      ),
    ).toBeUndefined();
  });

  it("is absent on another day than today", () => {
    const groups = listOf({
      day: dayResponse(YESTERDAY),
      gymWeek: gymWeek(1),
      runningWeek: runningWeek(5000),
      goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
      planDay: periodsDay([planPeriod(), readingPeriod(readingGoal(40))], {
        date: YESTERDAY,
      }),
    });

    expect(groups.map((group) => group.title)).toEqual(["To do"]);
  });

  it("shows the missed amount of a period on its last day among what was to do, flagged", () => {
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
          planDay: planDay([missed], {
            date: YESTERDAY,
            periods: [readingPeriod(missed)],
          }),
        },
        "To do",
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
  it("lists the routines done and declined that day with the actions they allow", () => {
    const done = planOccurrence({
      state: "done",
      doneOn: TODAY,
      resolvedBy: "manual",
      actions: ["reset"],
    });
    const sources = { planDay: planDay([done, DECLINED]) };

    expect(lineNamed(sources, "Done", "Vacuum")).toMatchObject({
      mark: "done",
      value: "Any time of the day",
      context: "Done on Wed 18 Nov",
      action: { kind: "occurrence", occurrence: done },
    });
    expect(lineNamed(sources, "Done", "Tidy the room")).toMatchObject({
      mark: "declined",
      context: "Declined",
      action: { kind: "occurrence", occurrence: DECLINED },
    });
    expect(namesOf(linesOf(sources, "To do today"))).not.toContain("Vacuum");
  });

  it("lists a time of a frequency done that day, whatever the day of its period it is keyed by", () => {
    const done = timeOfTheWeek({
      planId: 7,
      category: "other",
      title: "Stretching",
      state: "done",
      doneOn: TODAY,
      resolvedBy: "manual",
      actions: ["reset"],
    });

    expect(
      lineNamed({ planDay: planDay([done]) }, "Done", "Stretching"),
    ).toMatchObject({
      mark: "done",
      areaLabel: "Other",
      value: "Any time of the day",
      context: "Done on Wed 18 Nov",
      action: { kind: "occurrence", occurrence: done },
    });
  });

  it("keeps a time declined that day under Done with Undo, even when its own date is another day", () => {
    const declinedOverdue = timeOfTheWeek({
      planId: 2,
      title: "Change the sheets",
      state: "declined",
      declinedOn: TODAY,
      resolvedBy: "manual",
      actions: ["done", "reset"],
    });
    const sources = { planDay: planDay([declinedOverdue]) };

    expect(lineNamed(sources, "Done", "Change the sheets")).toMatchObject({
      mark: "declined",
      markLabel: "Declined",
      context: "Declined",
      action: { kind: "occurrence", occurrence: declinedOverdue },
    });
    expect(namesOf(linesOf(sources, "To do today"))).not.toContain(
      "Change the sheets",
    );
    expect(
      lineNamed(sources, "Done", "Change the sheets").flagged,
    ).toBeUndefined();
  });

  it("lists the routines, then the goals reached, then what was logged in the order drinks, outing, run, workout, learning, mood", () => {
    const reached = readingGoal(120, { state: "done", doneOn: TODAY });
    const lines = linesOf(
      {
        day: dayResponse(TODAY, {
          ...EVERYTHING_LOGGED,
          outings: [{ description: "Museum of fine arts" }],
        }),
        planDay: planDay([DECLINED], {
          periods: [
            readingPeriod(reached),
            planPeriod({
              amount: 3,
              standing: "done",
              reachedOn: TODAY,
              toActOn: null,
            }),
          ],
        }),
        gymWeek: gymWeek(3),
        runs: [MORNING_RUN],
        learning: learningDay(2, 30),
        gym: gymDay(),
      },
      "Done",
    );

    expect(namesOf(lines)).toEqual([
      "Tidy the room",
      "Gym this week",
      "Weekly reading",
      "Stretching",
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
      linesOf(sources, "Done").map((line) => [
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
      "Done",
    );

    expect(lines.map((line) => [line.name, line.value])).toEqual([
      ["Outings", "2 outings"],
      ["Workouts", "2 workouts"],
    ]);
  });

  it("shows the run of the day on a line of its own, which opens Activity", () => {
    expect(lineNamed({ runs: [MORNING_RUN] }, "Done", "Run")).toMatchObject({
      mark: "done",
      area: "activity",
      value: "10 km · 5:26 /km",
      context: "09:30 to 10:24",
      action: { kind: "area", area: "activity", label: "Open Activity" },
    });
    expect(
      lineNamed(
        { runs: [MORNING_RUN, garminRun(72, TODAY, 3000)] },
        "Done",
        "2 runs",
      ).value,
    ).toBe("13 km · 7:34 /km");
  });

  it("writes the run on the running routine done that day, and not on a second line", () => {
    const sources = {
      planDay: planDay([LONG_RUN_DONE]),
      runs: [MORNING_RUN],
    };

    expect(namesOf(linesOf(sources, "Done"))).toEqual(["Long run"]);
    expect(lineNamed(sources, "Done", "Long run")).toMatchObject({
      mark: "done",
      area: "activity",
      value: "10 km · 5:26 /km",
      context: "09:30 to 10:24 · routine of 8 km or more",
      action: { kind: "occurrence", occurrence: LONG_RUN_DONE },
    });
  });

  it("keeps the line of a running routine done that day as it is when the watch gave no run", () => {
    expect(
      lineNamed({ planDay: planDay([LONG_RUN_DONE]) }, "Done", "Long run"),
    ).toMatchObject({
      value: "8 km or more",
      context: "Done on Wed 18 Nov",
    });
  });

  it("marks a record set that day as a chip on the run, or on the routine that carries it", () => {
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
      lineNamed({ runs: [MORNING_RUN], records }, "Done", "Run").chip,
    ).toEqual({ text: "Longest run", tone: "ok" });
    expect(
      lineNamed(
        { planDay: planDay([LONG_RUN_DONE]), runs: [MORNING_RUN], records },
        "Done",
        "Long run",
      ).chip,
    ).toEqual({ text: "Longest run", tone: "ok" });
    expect(namesOf(linesOf({ runs: [MORNING_RUN], records }, "Done"))).toEqual([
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
      lineNamed({ runs: [MORNING_RUN], records: earlier }, "Done", "Run").chip,
    ).toBeUndefined();
    expect(
      lineNamed({ runs: [MORNING_RUN], records: otherRun }, "Done", "Run").chip,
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
    planDay: planDay([VACUUM, LONG_RUN_DONE], {
      next: GYM_NEXT,
      periods: [readingPeriod(readingGoal(40))],
    }),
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
      "Gym this week",
      "Running this week",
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
      "Longest run",
    );
  });
});
