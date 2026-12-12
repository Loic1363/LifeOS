import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  THREE_TIMES_A_WEEK,
  TUESDAY_EVENING,
  amountsOn,
  day,
  onDays,
  onWeekdays,
  samplePlan,
  storedOccurrence,
  timeOfPeriod,
  timelineInput,
  timelineOf,
  told,
  toldAll,
} from "../../../test/plan-samples.js";
import {
  type CalendarDate,
  calendarDateRange,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import { settledHomeOccurrences } from "./home-upkeep.js";
import {
  type PlanOccurrence,
  hasItsOwnDay,
  isOneTimeOfAPeriod,
  isOpen,
  isPeriodResult,
  settledOccurrences,
  settledOn,
  wasPostponed,
} from "./occurrence.js";
import type { Plan } from "./plan.js";
import {
  type PlanTimeline,
  dayItems,
  isShownOnADay,
  nextPlannedAfter,
  shownInTheDayOn,
  shownOn,
} from "./plan-day.js";
import {
  NO_EVIDENCE,
  NO_EVIDENCE_SOURCES,
  evidenceFor,
  goalProgress,
  validationDays,
} from "./plan-evidence.js";
import { isNothing, settlementOf } from "./plan-settlement.js";
import {
  bestWeekday,
  countOutcomes,
  goalPeriods,
  overallFigures,
  planFigures,
  ratesOf,
  statisticsSpan,
} from "./plan-statistics.js";
import { streakOf } from "./plan-streak.js";
import {
  type DateSpan,
  firstFixedDay,
  fixedDaysBetween,
  nextFixedDay,
  periodOf,
  periodsBetween,
} from "./rhythm-dates.js";

const TIDY: Plan = samplePlan();
const GYM: Plan = samplePlan({
  id: 2,
  category: "gym",
  name: "Home routine",
  rhythm: TUESDAY_EVENING,
});
const READING: Plan = samplePlan({
  id: 3,
  category: "reading",
  name: "Read",
  rhythm: HUNDRED_PAGES_A_WEEK,
  activeFrom: day("2026-11-30"),
});
const VACUUM_THREE_TIMES: Plan = samplePlan({
  id: 4,
  name: "Vacuum",
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});
const GYM_THREE_TIMES: Plan = samplePlan({
  id: 5,
  category: "gym",
  name: "Workout",
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

const FIRST_WEEK = ["2026-11-30", "2026-12-06"] as const;

const TIME_DONE = storedOccurrence(
  VACUUM_THREE_TIMES,
  timeOfPeriod(...FIRST_WEEK, {
    dueOn: "2026-11-30",
    state: "done",
    doneOn: "2026-12-02",
  }),
);
const TIME_DECLINED = storedOccurrence(
  VACUUM_THREE_TIMES,
  timeOfPeriod(...FIRST_WEEK, {
    dueOn: "2026-12-01",
    state: "declined",
    declinedOn: "2026-12-03",
  }),
);
const TIME_MISSED = storedOccurrence(
  VACUUM_THREE_TIMES,
  timeOfPeriod(...FIRST_WEEK, {
    dueOn: "2026-12-02",
    state: "missed",
    resolvedBy: "automatic",
  }),
);
const RESULT_REACHED = storedOccurrence(READING, {
  dueOn: "2026-12-06",
  state: "done",
  doneOn: "2026-12-03",
  windowStart: "2026-11-30",
  amount: 110,
});

function dates(values: readonly CalendarDate[]): readonly string[] {
  return values.map(formatCalendarDate);
}

function spans(values: readonly DateSpan[]): readonly string[] {
  return values.map(
    (span) =>
      `${formatCalendarDate(span.from)} to ${formatCalendarDate(span.to)}`,
  );
}

function firstOpenOf(plan: Plan, today = "2026-12-01"): PlanOccurrence {
  const open = timelineOf({ plan, today }).find(isOpen);
  if (open === undefined) {
    throw new Error(`The plan ${plan.name} has no open occurrence`);
  }
  return open;
}

describe("the kinds of occurrence", () => {
  const dated = storedOccurrence(GYM, {
    dueOn: "2026-12-01",
    state: "done",
    doneOn: "2026-12-01",
  });

  it("tells an occurrence with a day of its own, one time of a period and the result of a period", () => {
    const kinds = (occurrence: PlanOccurrence) => [
      hasItsOwnDay(occurrence),
      isOneTimeOfAPeriod(occurrence),
      isPeriodResult(occurrence),
    ];
    expect(kinds(dated)).toEqual([true, false, false]);
    expect(kinds(TIME_DONE)).toEqual([false, true, false]);
    expect(kinds(RESULT_REACHED)).toEqual([false, false, true]);
  });

  it("keeps the result counted in runs of a converted plan as the result of a period", () => {
    const inRuns: PlanOccurrence = {
      ...RESULT_REACHED,
      snapshot: {
        ...RESULT_REACHED.snapshot,
        goal: { period: "week", unit: "runs", amount: 3 },
      },
    };
    expect(isPeriodResult(inRuns)).toBe(true);
    expect(isOneTimeOfAPeriod(inRuns)).toBe(false);
  });

  it("calls postponed only an occurrence with a day of its own that left it", () => {
    const moved = storedOccurrence(GYM, {
      dueOn: "2026-12-01",
      state: "postponed",
      plannedOn: "2026-12-03",
    });
    expect(wasPostponed(moved)).toBe(true);
    expect(wasPostponed(dated)).toBe(false);
    expect(formatCalendarDate(TIME_DONE.plannedOn)).toBe("2026-12-06");
    expect(wasPostponed(TIME_DONE)).toBe(false);
    expect(wasPostponed(TIME_MISSED)).toBe(false);
    expect(wasPostponed(RESULT_REACHED)).toBe(false);
  });

  it("settles a done occurrence on the day it was done and a miss the day after its window", () => {
    expect(settledOn(dated)).toEqual(day("2026-12-01"));
    expect(settledOn(TIME_DONE)).toEqual(day("2026-12-02"));
    expect(settledOn(RESULT_REACHED)).toEqual(day("2026-12-03"));
    expect(settledOn(TIME_MISSED)).toEqual(day("2026-12-07"));
    expect(
      settledOn(
        storedOccurrence(GYM, { dueOn: "2026-12-01", state: "missed" }),
      ),
    ).toEqual(day("2026-12-02"));
    expect(
      settledOn(
        storedOccurrence(GYM, {
          dueOn: "2026-12-01",
          state: "postponed",
          plannedOn: "2026-12-03",
        }),
      ),
    ).toBeNull();
    expect(settledOn(firstOpenOf(VACUUM_THREE_TIMES))).toBeNull();
  });

  it("settles a declined time on the day it was declined and any other decline on its own date", () => {
    expect(settledOn(TIME_DECLINED)).toEqual(day("2026-12-03"));
    expect(settledOn({ ...TIME_DECLINED, declinedOn: null })).toEqual(
      day("2026-12-06"),
    );
    expect(
      settledOn(
        storedOccurrence(GYM, {
          dueOn: "2026-12-15",
          state: "declined",
          declinedOn: "2026-12-02",
        }),
      ),
    ).toEqual(day("2026-12-15"));
    expect(
      settledOn({
        ...RESULT_REACHED,
        state: "declined",
        doneOn: null,
        declinedOn: day("2026-12-02"),
      }),
    ).toEqual(day("2026-12-06"));
  });

  it("lists what is settled with the day it was settled", () => {
    expect(
      settledOccurrences([
        TIME_DONE,
        TIME_DECLINED,
        TIME_MISSED,
        firstOpenOf(VACUUM_THREE_TIMES),
      ]).map((occurrence) => [
        told(occurrence),
        formatCalendarDate(occurrence.settledOn),
      ]),
    ).toEqual([
      ["2026-11-30 done on 2026-12-02", "2026-12-02"],
      ["2026-12-01 declined", "2026-12-03"],
      ["2026-12-02 missed", "2026-12-07"],
    ]);
  });
});

describe("rhythm dates", () => {
  const TUESDAYS = { weekdays: [2], everyWeeks: 1 };
  const START = day("2026-12-01");

  it("finds the first chosen weekday on or after a day", () => {
    expect(firstFixedDay([2], START)).toEqual(day("2026-12-01"));
    expect(firstFixedDay([1], START)).toEqual(day("2026-12-07"));
    expect(firstFixedDay([4, 1], START)).toEqual(day("2026-12-03"));
    expect(firstFixedDay([3], day("2026-12-31"))).toEqual(day("2027-01-06"));
    expect(firstFixedDay([], START)).toBeNull();
  });

  it("lists the chosen weekdays of a span, none before the day the plan counts from", () => {
    const tuesdayAndSaturday = { weekdays: [2, 6], everyWeeks: 1 };
    expect(
      dates(
        fixedDaysBetween(tuesdayAndSaturday, START, START, day("2026-12-12")),
      ),
    ).toEqual(["2026-12-01", "2026-12-05", "2026-12-08", "2026-12-12"]);
    expect(
      dates(
        fixedDaysBetween(
          tuesdayAndSaturday,
          day("2026-12-03"),
          day("2026-11-20"),
          day("2026-12-12"),
        ),
      ),
    ).toEqual(["2026-12-05", "2026-12-08", "2026-12-12"]);
    expect(
      dates(
        fixedDaysBetween(
          tuesdayAndSaturday,
          START,
          day("2026-12-06"),
          day("2026-12-08"),
        ),
      ),
    ).toEqual(["2026-12-08"]);
    expect(
      fixedDaysBetween(
        { weekdays: [], everyWeeks: 1 },
        START,
        START,
        day("2026-12-31"),
      ),
    ).toEqual([]);
  });

  it("counts every N weeks from the week of the first chosen weekday on or after the day the plan counts from", () => {
    expect(
      dates(
        fixedDaysBetween(
          { weekdays: [2], everyWeeks: 2 },
          START,
          START,
          day("2027-01-12"),
        ),
      ),
    ).toEqual(["2026-12-01", "2026-12-15", "2026-12-29", "2027-01-12"]);
    expect(
      dates(
        fixedDaysBetween(
          { weekdays: [1], everyWeeks: 2 },
          START,
          START,
          day("2027-01-10"),
        ),
      ),
    ).toEqual(["2026-12-07", "2026-12-21", "2027-01-04"]);
    expect(
      dates(
        fixedDaysBetween(
          { weekdays: [2], everyWeeks: 3 },
          START,
          day("2026-12-10"),
          day("2027-01-31"),
        ),
      ),
    ).toEqual(["2026-12-22", "2027-01-12"]);
  });

  it("takes the week of the first day as week 0 when several weekdays are chosen", () => {
    const mondayAndThursday = { weekdays: [1, 4], everyWeeks: 2 };
    expect(
      dates(
        fixedDaysBetween(mondayAndThursday, START, START, day("2026-12-31")),
      ),
    ).toEqual([
      "2026-12-03",
      "2026-12-14",
      "2026-12-17",
      "2026-12-28",
      "2026-12-31",
    ]);
    expect(
      dates(
        fixedDaysBetween(
          mondayAndThursday,
          day("2026-12-04"),
          day("2026-12-04"),
          day("2026-12-31"),
        ),
      ),
    ).toEqual(["2026-12-07", "2026-12-10", "2026-12-21", "2026-12-24"]);
  });

  it("gives the fixed day that follows a day", () => {
    expect(nextFixedDay(TUESDAYS, START, START)).toEqual(day("2026-12-08"));
    expect(nextFixedDay(TUESDAYS, START, day("2026-12-07"))).toEqual(
      day("2026-12-08"),
    );
    expect(
      nextFixedDay({ weekdays: [2, 4], everyWeeks: 1 }, START, START),
    ).toEqual(day("2026-12-03"));
    expect(nextFixedDay({ weekdays: [], everyWeeks: 1 }, START, START)).toBe(
      null,
    );
  });

  it("skips the weeks in between when the days come back every N weeks", () => {
    const everyTwoWeeks = { weekdays: [2], everyWeeks: 2 };
    expect(nextFixedDay(everyTwoWeeks, START, START)).toEqual(
      day("2026-12-15"),
    );
    expect(nextFixedDay(everyTwoWeeks, START, day("2026-12-08"))).toEqual(
      day("2026-12-15"),
    );
    expect(nextFixedDay(everyTwoWeeks, START, day("2026-12-15"))).toEqual(
      day("2026-12-29"),
    );
    expect(
      nextFixedDay({ weekdays: [2], everyWeeks: 12 }, START, START),
    ).toEqual(day("2027-02-23"));
  });

  it("gives the ISO week and the calendar month of a day", () => {
    const weekly = { period: "week", everyWeeks: 1 } as const;
    const monthly = { period: "month", everyWeeks: 1 } as const;
    expect(periodOf(weekly, START, day("2026-12-03"))).toEqual({
      from: day("2026-11-30"),
      to: day("2026-12-06"),
    });
    expect(periodOf(weekly, START, day("2026-12-07"))).toEqual({
      from: day("2026-12-07"),
      to: day("2026-12-13"),
    });
    expect(periodOf(monthly, START, day("2028-02-10"))).toEqual({
      from: day("2028-02-01"),
      to: day("2028-02-29"),
    });
    expect(periodOf(monthly, START, day("2027-02-10"))).toEqual({
      from: day("2027-02-01"),
      to: day("2027-02-28"),
    });
  });

  it("starts the blocks of N weeks at the ISO week of the day the plan counts from", () => {
    const everyTwoWeeks = { period: "week", everyWeeks: 2 } as const;
    const everyFourWeeks = { period: "week", everyWeeks: 4 } as const;
    expect(
      spans([
        periodOf(everyTwoWeeks, START, day("2026-12-03")),
        periodOf(everyTwoWeeks, START, day("2026-12-13")),
        periodOf(everyTwoWeeks, START, day("2026-12-14")),
      ]),
    ).toEqual([
      "2026-11-30 to 2026-12-13",
      "2026-11-30 to 2026-12-13",
      "2026-12-14 to 2026-12-27",
    ]);
    expect(
      spans([
        periodOf(everyFourWeeks, day("2026-12-10"), day("2026-12-10")),
        periodOf(everyFourWeeks, day("2026-12-10"), day("2027-01-03")),
        periodOf(everyFourWeeks, day("2026-12-10"), day("2027-01-04")),
      ]),
    ).toEqual([
      "2026-12-07 to 2027-01-03",
      "2026-12-07 to 2027-01-03",
      "2027-01-04 to 2027-01-31",
    ]);
    expect(
      spans([periodOf(everyTwoWeeks, day("2026-12-08"), day("2026-12-03"))]),
    ).toEqual(["2026-11-23 to 2026-12-06"]);
  });

  it("lists the periods that touch a span", () => {
    expect(
      spans(
        periodsBetween(
          { period: "month", everyWeeks: 1 },
          START,
          day("2026-12-15"),
          day("2027-02-01"),
        ),
      ),
    ).toEqual([
      "2026-12-01 to 2026-12-31",
      "2027-01-01 to 2027-01-31",
      "2027-02-01 to 2027-02-28",
    ]);
    expect(
      spans(
        periodsBetween(
          { period: "week", everyWeeks: 2 },
          START,
          START,
          day("2026-12-28"),
        ),
      ),
    ).toEqual([
      "2026-11-30 to 2026-12-13",
      "2026-12-14 to 2026-12-27",
      "2026-12-28 to 2027-01-10",
    ]);
    expect(
      spans(
        periodsBetween(
          { period: "week", everyWeeks: 1 },
          START,
          START,
          day("2026-12-06"),
        ),
      ),
    ).toEqual(["2026-11-30 to 2026-12-06"]);
  });
});

describe("evidence", () => {
  const sources = {
    ...NO_EVIDENCE_SOURCES,
    gymDays: [
      { date: day("2026-12-01"), sets: 9 },
      { date: day("2026-12-02"), sets: 2 },
    ],
    books: [
      {
        id: 1,
        finishedOn: day("2026-12-04"),
        marks: [
          { day: day("2026-12-01"), page: 40 },
          { day: day("2026-12-04"), page: 100 },
        ],
      },
      {
        id: 2,
        finishedOn: null,
        marks: [{ day: day("2026-12-02"), page: 15 }],
      },
    ],
    series: [
      {
        id: 7,
        viewings: [{ day: day("2026-12-01") }, { day: day("2026-12-01") }],
      },
      { id: 8, viewings: [{ day: day("2026-12-03") }] },
    ],
  };
  const week = { from: day("2026-11-30"), to: day("2026-12-06") };

  it("takes the gym sessions for a gym plan, a day with three sets at least", () => {
    expect(
      evidenceFor({ category: "gym", link: null }, sources).sessionDays,
    ).toEqual(onDays("2026-12-01"));
  });

  it("counts the pages of the linked book, or of every book without a link", () => {
    const pages = { unit: "pages", amount: 100 } as const;
    expect(
      goalProgress(
        pages,
        evidenceFor({ category: "reading", link: null }, sources),
        week,
      ),
    ).toEqual({ amount: 115, reachedOn: day("2026-12-04") });
    expect(
      goalProgress(
        pages,
        evidenceFor(
          { category: "reading", link: { kind: "book", id: 2 } },
          sources,
        ),
        week,
      ),
    ).toEqual({ amount: 15, reachedOn: null });
    expect(
      goalProgress(
        { unit: "books", amount: 1 },
        evidenceFor({ category: "reading", link: null }, sources),
        week,
      ),
    ).toEqual({ amount: 1, reachedOn: day("2026-12-04") });
  });

  it("counts the viewings of the linked series, rewatches included", () => {
    const episodes = { unit: "episodes", amount: 3 } as const;
    expect(
      goalProgress(
        episodes,
        evidenceFor({ category: "series", link: null }, sources),
        week,
      ),
    ).toEqual({ amount: 3, reachedOn: day("2026-12-03") });
    expect(
      goalProgress(
        episodes,
        evidenceFor(
          { category: "series", link: { kind: "series", id: 7 } },
          sources,
        ),
        week,
      ).amount,
    ).toBe(2);
  });

  it("has nothing for a home task nor for another routine", () => {
    expect(evidenceFor({ category: "home", link: null }, sources)).toEqual({
      sessionDays: [],
      runs: [],
      pages: [],
      episodes: [],
      books: [],
    });
    expect(evidenceFor({ category: "other", link: null }, sources)).toEqual(
      NO_EVIDENCE,
    );
  });

  it("validates a gym time by each session day of a span, in order", () => {
    const evidence = {
      ...NO_EVIDENCE,
      sessionDays: onDays("2026-12-05", "2026-12-01", "2026-12-08"),
    };
    expect(
      dates(validationDays("gym", { targetKm: null }, evidence, week)),
    ).toEqual(["2026-12-01", "2026-12-05"]);
    expect(
      validationDays("gym", { targetKm: null }, evidence, {
        from: day("2026-12-06"),
        to: day("2026-12-05"),
      }),
    ).toEqual([]);
  });

  it("validates a running time by each run of a span that reaches the distance", () => {
    const evidence = {
      ...NO_EVIDENCE,
      runs: [
        ...amountsOn({ "2026-12-03": 9, "2026-12-01": 5 }),
        ...amountsOn({ "2026-12-03": 8, "2026-12-07": 12 }),
      ],
    };
    expect(
      dates(validationDays("running", { targetKm: null }, evidence, week)),
    ).toEqual(["2026-12-01", "2026-12-03", "2026-12-03"]);
    expect(
      dates(validationDays("running", { targetKm: 8 }, evidence, week)),
    ).toEqual(["2026-12-03", "2026-12-03"]);
  });

  it("validates nothing by itself for a home, reading, series or other routine", () => {
    const evidence = {
      sessionDays: onDays("2026-12-01"),
      runs: amountsOn({ "2026-12-01": 10 }),
      pages: amountsOn({ "2026-12-01": 50 }),
      episodes: amountsOn({ "2026-12-01": 2 }),
      books: amountsOn({ "2026-12-01": 1 }),
    };
    for (const category of ["home", "reading", "series", "other"] as const) {
      expect(
        validationDays(category, { targetKm: null }, evidence, week),
      ).toEqual([]);
    }
  });

  it("counts one per run for a result in runs kept from a converted plan, and nothing for times", () => {
    const evidence = {
      ...NO_EVIDENCE,
      runs: amountsOn({ "2026-12-01": 5, "2026-12-03": 9 }),
    };
    expect(goalProgress({ unit: "runs", amount: 2 }, evidence, week)).toEqual({
      amount: 2,
      reachedOn: day("2026-12-03"),
    });
    expect(goalProgress({ unit: "times", amount: 1 }, evidence, week)).toEqual({
      amount: 0,
      reachedOn: null,
    });
  });
});

describe("settlement", () => {
  it("stores what is settled and nothing that is still planned", () => {
    const settlement = settlementOf(
      timelineInput({
        plan: GYM,
        today: "2026-12-09",
        evidence: { sessionDays: onDays("2026-12-01") },
      }),
    );
    expect(settlement.saves.map(told)).toEqual([
      "2026-12-01 done on 2026-12-01",
      "2026-12-08 missed",
    ]);
    expect(settlement.saves.every((occurrence) => occurrence.stored)).toBe(
      true,
    );
    expect(settlement.removals).toEqual([]);
  });

  it("has nothing to do once everything is stored", () => {
    expect(
      isNothing(
        settlementOf(
          timelineInput({
            plan: GYM,
            today: "2026-12-07",
            evidence: { sessionDays: onDays("2026-12-01") },
            stored: [
              {
                dueOn: "2026-12-01",
                state: "done",
                doneOn: "2026-12-01",
                resolvedBy: "automatic",
              },
            ],
          }),
        ),
      ),
    ).toBe(true);
  });

  it("stores the change of a row that follows the data, and removes one that is open again", () => {
    const lateRun = settlementOf(
      timelineInput({
        plan: samplePlan({ category: "running", rhythm: onWeekdays([6]) }),
        today: "2026-12-07",
        stored: [
          { dueOn: "2026-12-05", state: "missed", resolvedBy: "automatic" },
        ],
        evidence: { runs: amountsOn({ "2026-12-05": 6 }) },
      }),
    );
    expect(lateRun.saves.map(told)).toEqual(["2026-12-05 done on 2026-12-05"]);
    const deletedWorkout = settlementOf(
      timelineInput({
        plan: GYM,
        today: "2026-12-01",
        stored: [
          {
            dueOn: "2026-12-01",
            state: "done",
            doneOn: "2026-12-01",
            resolvedBy: "automatic",
          },
        ],
      }),
    );
    expect(deletedWorkout.saves).toEqual([]);
    expect(deletedWorkout.removals).toEqual([day("2026-12-01")]);
  });

  it("stores the settled times of a frequency and has nothing to do the second time", () => {
    const input = timelineInput({
      plan: GYM_THREE_TIMES,
      today: "2026-12-08",
      evidence: { sessionDays: onDays("2026-12-01", "2026-12-03") },
    });
    const first = settlementOf(input);
    expect(first.saves.map(told)).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 done on 2026-12-03",
      "2026-12-02 missed",
    ]);
    expect(first.saves.every((occurrence) => occurrence.stored)).toBe(true);
    expect(first.removals).toEqual([]);
    expect(isNothing(settlementOf({ ...input, stored: first.saves }))).toBe(
      true,
    );
  });

  it("stores only the time that changed when a session arrives late", () => {
    const input = timelineInput({
      plan: GYM_THREE_TIMES,
      today: "2026-12-08",
      evidence: { sessionDays: onDays("2026-12-01", "2026-12-03") },
    });
    const withTheLateSession = settlementOf({
      ...input,
      stored: settlementOf(input).saves,
      evidence: {
        ...input.evidence,
        sessionDays: onDays("2026-12-01", "2026-12-03", "2026-12-05"),
      },
    });
    expect(withTheLateSession.saves.map(told)).toEqual([
      "2026-12-02 done on 2026-12-05",
    ]);
    expect(withTheLateSession.removals).toEqual([]);
  });

  it("removes the stored time whose session is gone while its period still runs", () => {
    const settlement = settlementOf(
      timelineInput({
        plan: GYM_THREE_TIMES,
        today: "2026-12-03",
        stored: [
          timeOfPeriod(...FIRST_WEEK, {
            dueOn: "2026-11-30",
            state: "done",
            doneOn: "2026-12-01",
            resolvedBy: "automatic",
          }),
        ],
      }),
    );
    expect(settlement.saves).toEqual([]);
    expect(settlement.removals).toEqual([day("2026-11-30")]);
  });

  it("keeps a time changed by hand as it is stored", () => {
    expect(
      isNothing(
        settlementOf(
          timelineInput({
            plan: GYM_THREE_TIMES,
            today: "2026-12-03",
            stored: [
              timeOfPeriod(...FIRST_WEEK, {
                dueOn: "2026-11-30",
                state: "declined",
                declinedOn: "2026-12-02",
              }),
            ],
          }),
        ),
      ),
    ).toBe(true);
  });
});

describe("the streak of a plan", () => {
  const streak = (
    states: readonly ("done" | "declined" | "missed" | "postponed")[],
  ) =>
    streakOf(
      states.map((state, index) =>
        storedOccurrence(GYM, {
          dueOn: formatCalendarDate(
            day(`2026-12-${String(index + 1).padStart(2, "0")}`),
          ),
          state,
        }),
      ),
    );

  it("counts the occurrences done in a row", () => {
    expect(streak(["done", "done", "done"])).toEqual({ current: 3, best: 3 });
    expect(streak([])).toEqual({ current: 0, best: 0 });
  });

  it("is broken by a miss and keeps its best", () => {
    expect(streak(["done", "done", "missed", "done"])).toEqual({
      current: 1,
      best: 2,
    });
  });

  it("is frozen by a decline, which neither breaks it nor counts in it", () => {
    expect(streak(["done", "declined", "done"])).toEqual({
      current: 2,
      best: 2,
    });
    expect(streak(["done", "done", "declined", "postponed"])).toEqual({
      current: 2,
      best: 2,
    });
  });

  it("counts the times of a frequency one by one", () => {
    expect(
      streakOf(
        timelineOf({
          plan: GYM_THREE_TIMES,
          today: "2026-12-08",
          evidence: {
            sessionDays: onDays("2026-12-01", "2026-12-03", "2026-12-08"),
          },
        }),
      ),
    ).toEqual({ current: 1, best: 2 });
  });
});

describe("the plans of a day", () => {
  function onTheDay(
    timelines: readonly PlanTimeline[],
    date: string,
  ): readonly string[] {
    return dayItems(timelines, day(date)).map((item) => told(item.occurrence));
  }

  it("lists what is planned that day, the earliest time first", () => {
    const timelines = [TIDY, GYM].map((plan) => ({
      plan,
      timeline: timelineOf({ plan, today: "2026-12-01", until: "2026-12-31" }),
    }));
    expect(
      dayItems(timelines, day("2026-12-01")).map((item) => [
        item.plan.id,
        item.occurrence.snapshot.title,
      ]),
    ).toEqual([
      [2, "Home routine"],
      [1, "Tidy the room"],
    ]);
    expect(dayItems(timelines, day("2026-12-02"))).toEqual([]);
    const next = nextPlannedAfter(timelines, day("2026-12-01"));
    expect(next?.occurrence.snapshot.title).toBe("Home routine");
    expect(next && told(next.occurrence)).toBe("2026-12-08 planned");
  });

  it("shows a time on the day it was done, on the day it was declined, or on the last day of its period", () => {
    expect(shownOn(TIME_DONE)).toEqual(day("2026-12-02"));
    expect(shownOn(TIME_DECLINED)).toEqual(day("2026-12-03"));
    expect(shownOn({ ...TIME_DECLINED, declinedOn: null })).toEqual(
      day("2026-12-06"),
    );
    expect(shownOn(TIME_MISSED)).toEqual(day("2026-12-06"));
    expect(shownInTheDayOn(TIME_DONE)).toEqual(day("2026-12-02"));
    expect(shownInTheDayOn(TIME_DECLINED)).toEqual(day("2026-12-03"));
    expect(shownInTheDayOn(TIME_MISSED)).toEqual(day("2026-12-06"));
  });

  it("shows the occurrences with a day of their own and the settled times, never an open time nor the result of a period", () => {
    const dated = timelineOf({ plan: GYM, today: "2026-12-01" });
    expect(dated.map(isShownOnADay)).toEqual([true]);
    expect(
      isShownOnADay(
        storedOccurrence(GYM, { dueOn: "2026-12-01", state: "missed" }),
      ),
    ).toBe(true);
    expect([TIME_DONE, TIME_DECLINED, TIME_MISSED].map(isShownOnADay)).toEqual([
      true,
      true,
      true,
    ]);
    expect(isShownOnADay(firstOpenOf(VACUUM_THREE_TIMES))).toBe(false);
    expect(isShownOnADay(RESULT_REACHED)).toBe(false);
    expect(isShownOnADay(firstOpenOf(READING))).toBe(false);
  });

  it("lists a settled time on its day", () => {
    const timelines = [
      {
        plan: VACUUM_THREE_TIMES,
        timeline: [TIME_DONE, TIME_DECLINED, TIME_MISSED],
      },
    ];
    expect(onTheDay(timelines, "2026-12-02")).toEqual([
      "2026-11-30 done on 2026-12-02",
    ]);
    expect(onTheDay(timelines, "2026-12-03")).toEqual(["2026-12-01 declined"]);
    expect(onTheDay(timelines, "2026-12-06")).toEqual(["2026-12-02 missed"]);
    expect(onTheDay(timelines, "2026-11-30")).toEqual([]);
    expect(onTheDay(timelines, "2026-12-01")).toEqual([]);
  });

  it("never lists an open time nor the result of a period", () => {
    const timelines = [
      {
        plan: VACUUM_THREE_TIMES,
        timeline: timelineOf({
          plan: VACUUM_THREE_TIMES,
          today: "2026-12-01",
          until: "2026-12-13",
        }),
      },
      {
        plan: READING,
        timeline: timelineOf({
          plan: READING,
          today: "2026-12-08",
          until: "2026-12-13",
          evidence: { pages: amountsOn({ "2026-12-03": 120 }) },
        }),
      },
    ];
    expect(timelines.map(({ timeline }) => toldAll(timeline))).toEqual([
      [
        "2026-11-30 planned",
        "2026-12-01 planned",
        "2026-12-02 planned",
        "2026-12-07 planned",
        "2026-12-08 planned",
        "2026-12-09 planned",
      ],
      ["2026-12-06 done on 2026-12-03", "2026-12-13 planned"],
    ]);
    expect(
      calendarDateRange(day("2026-11-30"), day("2026-12-13")).flatMap((date) =>
        dayItems(timelines, date),
      ),
    ).toEqual([]);
  });

  it("gives as the next planned one only an open occurrence with a day of its own", () => {
    const of = (plan: Plan, today: string): PlanTimeline => ({
      plan,
      timeline: timelineOf({ plan, today, until: "2026-12-31" }),
    });
    const withoutADay = [
      of(VACUUM_THREE_TIMES, "2026-12-01"),
      of(READING, "2026-12-01"),
    ];
    expect(nextPlannedAfter(withoutADay, day("2026-12-01"))).toBeNull();
    const next = nextPlannedAfter(
      [...withoutADay, of(GYM, "2026-12-09")],
      day("2026-12-01"),
    );
    expect(next?.plan.id).toBe(2);
    expect(next && told(next.occurrence)).toBe("2026-12-15 planned");
  });

  it("gives a postponed occurrence as the next planned one on its new day", () => {
    const timelines = [
      {
        plan: GYM,
        timeline: timelineOf({
          plan: GYM,
          today: "2026-12-01",
          until: "2026-12-31",
          stored: [
            {
              dueOn: "2026-12-01",
              state: "postponed",
              plannedOn: "2026-12-03",
              windowStart: "2026-12-01",
            },
          ],
        }),
      },
    ];
    const next = (after: string) => {
      const item = nextPlannedAfter(timelines, day(after));
      return item === null ? null : told(item.occurrence);
    };
    expect(next("2026-12-01")).toBe("2026-12-01 postponed");
    expect(next("2026-12-03")).toBe("2026-12-08 planned");
    expect(next("2026-12-31")).toBeNull();
  });

  it("shows a declined occurrence on the day it was declined, even when its own date is later", () => {
    const declined = storedOccurrence(GYM, {
      dueOn: "2026-12-15",
      state: "declined",
      declinedOn: "2026-12-02",
    });
    const timelines = [{ plan: GYM, timeline: [declined] }];

    expect(onTheDay(timelines, "2026-12-02")).toEqual(["2026-12-15 declined"]);
    expect(onTheDay(timelines, "2026-12-15")).toEqual([]);
    expect(shownInTheDayOn(declined)).toEqual(day("2026-12-02"));
    expect(shownOn(declined)).toEqual(day("2026-12-15"));
  });

  it("shows a declined occurrence of an earlier date on the day it was declined too", () => {
    const declined = storedOccurrence(GYM, {
      dueOn: "2026-12-01",
      state: "declined",
      declinedOn: "2026-12-07",
    });
    const timelines = [{ plan: GYM, timeline: [declined] }];

    expect(onTheDay(timelines, "2026-12-07")).toEqual(["2026-12-01 declined"]);
    expect(onTheDay(timelines, "2026-12-01")).toEqual([]);
  });

  it("keeps a decline stored without its day on the date of its occurrence", () => {
    const declined = storedOccurrence(GYM, {
      dueOn: "2026-12-15",
      state: "declined",
    });
    const timelines = [{ plan: GYM, timeline: [declined] }];

    expect(shownInTheDayOn(declined)).toEqual(day("2026-12-15"));
    expect(onTheDay(timelines, "2026-12-15")).toEqual(["2026-12-15 declined"]);
  });

  it("keeps the day of a done or a missed occurrence as it was", () => {
    const doneAfterAPostponement = storedOccurrence(GYM, {
      dueOn: "2026-12-01",
      plannedOn: "2026-12-03",
      windowStart: "2026-12-01",
      state: "done",
      doneOn: "2026-12-02",
    });
    const missed = storedOccurrence(GYM, {
      dueOn: "2026-12-08",
      state: "missed",
    });
    const missedAfterAPostponement = storedOccurrence(GYM, {
      dueOn: "2026-12-15",
      plannedOn: "2026-12-17",
      windowStart: "2026-12-15",
      state: "missed",
    });

    expect(shownInTheDayOn(doneAfterAPostponement)).toEqual(day("2026-12-02"));
    expect(shownInTheDayOn(missed)).toEqual(day("2026-12-08"));
    expect(shownInTheDayOn(missedAfterAPostponement)).toEqual(
      day("2026-12-17"),
    );
  });

  it("shows an occurrence done on another day than its own on the day it was done", () => {
    const timelines = [
      {
        plan: GYM,
        timeline: timelineOf({
          plan: GYM,
          today: "2026-12-04",
          until: "2026-12-08",
          stored: [
            {
              dueOn: "2026-12-01",
              plannedOn: "2026-12-03",
              windowStart: "2026-12-01",
              state: "done",
              doneOn: "2026-12-02",
            },
          ],
        }),
      },
    ];
    expect(onTheDay(timelines, "2026-12-02")).toEqual([
      "2026-12-01 done on 2026-12-02",
    ]);
    expect(onTheDay(timelines, "2026-12-01")).toEqual([]);
    expect(onTheDay(timelines, "2026-12-03")).toEqual([]);
    expect(onTheDay(timelines, "2026-12-08")).toEqual(["2026-12-08 planned"]);
  });
});

describe("statistics", () => {
  const gymTimeline = timelineOf({
    plan: GYM,
    today: "2026-12-30",
    evidence: { sessionDays: onDays("2026-12-01", "2026-12-08", "2026-12-22") },
    stored: [{ dueOn: "2026-12-29", state: "declined" }],
  });
  const timesTimeline = [TIME_DONE, TIME_DECLINED, TIME_MISSED];
  const span = statisticsSpan(day("2026-12-30"), 12);

  it("covers whole weeks up to today", () => {
    expect(span).toEqual({ from: day("2026-10-12"), to: day("2026-12-30") });
  });

  it("counts what was done, declined and missed, and their shares", () => {
    const counts = countOutcomes(settledOccurrences(gymTimeline));
    expect(counts).toEqual({ done: 3, declined: 1, missed: 1, postponed: 0 });
    expect(ratesOf(counts)).toEqual({
      success: 0.6,
      declined: 0.2,
      missed: 0.2,
    });
    expect(ratesOf({ done: 0, declined: 0, missed: 0, postponed: 0 })).toEqual({
      success: null,
      declined: null,
      missed: null,
    });
  });

  it("gives each plan its figures over the span and its streak over all time", () => {
    const figures = planFigures(gymTimeline, span, day("2026-12-30"));
    expect(figures.counts.done).toBe(3);
    expect(figures.streak).toEqual({ current: 1, best: 2 });
    expect(figures.periods).toEqual([]);
  });

  it("tells the weekday kept best and the outcomes of each week", () => {
    const overall = overallFigures(
      [{ plan: GYM, timeline: gymTimeline }],
      span,
    );
    expect(bestWeekday(overall.weekdays)).toEqual({
      weekday: 2,
      done: 3,
      settled: 5,
    });
    expect(overall.weeks).toHaveLength(12);
    expect(overall.weeks.at(-1)).toMatchObject({
      weekStart: day("2026-12-28"),
      declined: 1,
    });
    expect(overall.weeks.at(-2)).toMatchObject({ done: 1, missed: 0 });
    expect(overall.bestStreak).toBe(2);
  });

  it("counts the times in the outcomes and leaves them out of the weekdays", () => {
    const overall = overallFigures(
      [
        { plan: GYM, timeline: gymTimeline },
        { plan: VACUUM_THREE_TIMES, timeline: timesTimeline },
      ],
      span,
    );
    expect(overall.counts).toEqual({
      done: 4,
      declined: 2,
      missed: 2,
      postponed: 0,
    });
    expect(overall.weekdays).toEqual([
      { weekday: 1, done: 0, settled: 0 },
      { weekday: 2, done: 3, settled: 5 },
      { weekday: 3, done: 0, settled: 0 },
      { weekday: 4, done: 0, settled: 0 },
      { weekday: 5, done: 0, settled: 0 },
      { weekday: 6, done: 0, settled: 0 },
      { weekday: 7, done: 0, settled: 0 },
    ]);
    expect(overall.weeks.at(-5)).toEqual({
      weekStart: day("2026-11-30"),
      done: 2,
      declined: 1,
      missed: 0,
      postponed: 0,
    });
    expect(overall.weeks.at(-4)).toEqual({
      weekStart: day("2026-12-07"),
      done: 1,
      declined: 0,
      missed: 1,
      postponed: 0,
    });
  });

  it("counts a postponed occurrence that was done as done and as postponed", () => {
    const counts = countOutcomes(
      settledOccurrences([
        storedOccurrence(GYM, {
          dueOn: "2026-12-01",
          plannedOn: "2026-12-03",
          state: "done",
          doneOn: "2026-12-03",
        }),
      ]),
    );
    expect(counts).toEqual({ done: 1, declined: 0, missed: 0, postponed: 1 });
  });

  it("never counts a time nor the result of a period as postponed", () => {
    expect(
      countOutcomes(settledOccurrences([...timesTimeline, RESULT_REACHED])),
    ).toEqual({ done: 2, declined: 1, missed: 1, postponed: 0 });
  });

  it("lists the periods of an amount with their amount and target", () => {
    const timeline = timelineOf({
      plan: READING,
      today: "2026-12-09",
      until: "2026-12-20",
      evidence: {
        pages: amountsOn({ "2026-12-01": 120, "2026-12-08": 30 }),
      },
    });
    expect(
      goalPeriods(timeline, day("2026-12-09")).map((period) => [
        formatCalendarDate(period.periodStart),
        formatCalendarDate(period.periodEnd),
        period.amount,
        period.target,
        period.state,
      ]),
    ).toEqual([
      ["2026-11-30", "2026-12-06", 120, 100, "done"],
      ["2026-12-07", "2026-12-13", 30, 100, "planned"],
    ]);
  });

  it("lists the periods of times with the times done and asked for, planned while one is open", () => {
    const timeline = timelineOf({
      plan: GYM_THREE_TIMES,
      today: "2026-12-15",
      until: "2026-12-27",
      evidence: {
        sessionDays: onDays(
          "2026-12-01",
          "2026-12-02",
          "2026-12-03",
          "2026-12-08",
          "2026-12-14",
        ),
      },
    });
    expect(
      goalPeriods(timeline, day("2026-12-15")).map((period) => [
        formatCalendarDate(period.periodStart),
        formatCalendarDate(period.periodEnd),
        period.amount,
        period.target,
        period.state,
      ]),
    ).toEqual([
      ["2026-11-30", "2026-12-06", 3, 3, "done"],
      ["2026-12-07", "2026-12-13", 1, 3, "missed"],
      ["2026-12-14", "2026-12-20", 1, 3, "planned"],
    ]);
    expect(planFigures(timeline, span, day("2026-12-15")).periods).toHaveLength(
      3,
    );
  });

  it("shows the last 12 periods at most", () => {
    const timeline = timelineOf({
      plan: { ...READING, activeFrom: day("2026-06-01") },
      today: "2026-12-09",
    });
    const periods = goalPeriods(timeline, day("2026-12-09"));
    expect(periods).toHaveLength(12);
    expect(periods.at(-1)?.periodEnd).toEqual(day("2026-12-13"));
    expect(periods.at(0)?.periodEnd).toEqual(day("2026-09-27"));
  });
});

describe("the upkeep of the home", () => {
  it("takes what is settled of the home plans, their times included", () => {
    const timelines: readonly PlanTimeline[] = [
      {
        plan: VACUUM_THREE_TIMES,
        timeline: [
          TIME_DONE,
          TIME_DECLINED,
          TIME_MISSED,
          firstOpenOf(VACUUM_THREE_TIMES, "2026-12-07"),
        ],
      },
      {
        plan: TIDY,
        timeline: timelineOf({
          plan: TIDY,
          today: "2026-12-08",
          stored: [
            { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
          ],
        }),
      },
      {
        plan: GYM,
        timeline: timelineOf({
          plan: GYM,
          today: "2026-12-08",
          evidence: { sessionDays: onDays("2026-12-01") },
        }),
      },
      {
        plan: { ...GYM_THREE_TIMES, category: "other" },
        timeline: [{ ...TIME_DONE, planId: 5 }],
      },
    ];
    expect(
      settledHomeOccurrences(timelines).map((occurrence) => [
        occurrence.planId,
        told(occurrence),
        formatCalendarDate(occurrence.settledOn),
      ]),
    ).toEqual([
      [4, "2026-11-30 done on 2026-12-02", "2026-12-02"],
      [4, "2026-12-01 declined", "2026-12-03"],
      [4, "2026-12-02 missed", "2026-12-07"],
      [1, "2026-12-01 done on 2026-12-01", "2026-12-01"],
    ]);
  });
});
