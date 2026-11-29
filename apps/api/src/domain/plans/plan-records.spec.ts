import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  TUESDAY_EVENING,
  amountsOn,
  day,
  onDays,
  samplePlan,
  storedOccurrence,
  timelineInput,
  timelineOf,
  told,
} from "../../../test/plan-samples.js";
import { formatCalendarDate } from "../calendar/calendar-date.js";
import { settledOccurrences } from "./occurrence.js";
import type { Plan } from "./plan.js";
import {
  dayItems,
  nextPlannedAfter,
  overdueSince,
  shownInTheDayOn,
  shownOn,
} from "./plan-day.js";
import {
  NO_EVIDENCE_SOURCES,
  evidenceFor,
  goalProgress,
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
  monthlyDatesBetween,
  nextMonthlyDate,
  nextWeekdayDate,
  periodOf,
  periodsBetween,
  weekdayDatesBetween,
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

function dates(values: readonly { year: number }[]): readonly string[] {
  return values.map((value) =>
    formatCalendarDate(value as Parameters<typeof formatCalendarDate>[0]),
  );
}

describe("rhythm dates", () => {
  it("lists the chosen weekdays of a span", () => {
    expect(
      dates(weekdayDatesBetween([2, 6], day("2026-12-01"), day("2026-12-12"))),
    ).toEqual(["2026-12-01", "2026-12-05", "2026-12-08", "2026-12-12"]);
    expect(nextWeekdayDate([2], day("2026-12-01"))).toEqual(day("2026-12-08"));
    expect(nextWeekdayDate([2, 4], day("2026-12-01"))).toEqual(
      day("2026-12-03"),
    );
  });

  it("puts a day of the month on the last day of a shorter month", () => {
    expect(
      dates(monthlyDatesBetween(30, day("2027-01-31"), day("2027-04-30"))),
    ).toEqual(["2027-02-28", "2027-03-30", "2027-04-30"]);
    expect(nextMonthlyDate(31, day("2027-01-31"))).toEqual(day("2027-02-28"));
    expect(nextMonthlyDate(15, day("2027-01-10"))).toEqual(day("2027-01-15"));
  });

  it("gives the ISO week and the calendar month of a day", () => {
    expect(periodOf("week", day("2026-12-03"))).toEqual({
      from: day("2026-11-30"),
      to: day("2026-12-06"),
    });
    expect(periodOf("month", day("2028-02-10"))).toEqual({
      from: day("2028-02-01"),
      to: day("2028-02-29"),
    });
    expect(
      periodsBetween("month", day("2026-12-15"), day("2027-02-01")).map(
        (period) => formatCalendarDate(period.to),
      ),
    ).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]);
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

  it("takes the gym sessions for a gym plan, a day with three sets at least", () => {
    expect(
      evidenceFor({ category: "gym", link: null }, sources).sessionDays,
    ).toEqual(onDays("2026-12-01"));
  });

  it("counts the pages of the linked book, or of every book without a link", () => {
    const week = { from: day("2026-11-30"), to: day("2026-12-06") };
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
    const week = { from: day("2026-11-30"), to: day("2026-12-06") };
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

  it("has nothing for a home task", () => {
    expect(evidenceFor({ category: "home", link: null }, sources)).toEqual({
      sessionDays: [],
      runs: [],
      pages: [],
      episodes: [],
      books: [],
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
        plan: samplePlan({
          category: "running",
          rhythm: {
            kind: "weekdays",
            weekdays: [6],
            startMinute: null,
            endMinute: null,
          },
        }),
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
});

describe("the plans of a day", () => {
  it("lists what is planned that day, the earliest time first", () => {
    const today = day("2026-12-01");
    const timelines = [TIDY, GYM].map((plan) => ({
      plan,
      timeline: timelineOf({ plan, today: "2026-12-01", until: "2026-12-31" }),
    }));
    expect(
      dayItems(timelines, today, today).map(
        (item) => item.occurrence.snapshot.title,
      ),
    ).toEqual(["Home routine", "Tidy the room"]);
    expect(dayItems(timelines, day("2026-12-02"), today)).toEqual([]);
    expect(nextPlannedAfter(timelines, today)?.occurrence.snapshot.title).toBe(
      "Home routine",
    );
  });

  it("puts what is overdue first: past its due date, or missed and not done since", () => {
    const pastDue = {
      plan: TIDY,
      timeline: timelineOf({
        plan: TIDY,
        today: "2026-12-03",
        until: "2026-12-31",
      }),
    };
    expect(overdueSince(pastDue, day("2026-12-03"))).toEqual(day("2026-12-01"));
    const missed = {
      plan: TIDY,
      timeline: timelineOf({
        plan: TIDY,
        today: "2026-12-07",
        until: "2026-12-31",
      }),
    };
    expect(overdueSince(missed, day("2026-12-07"))).toEqual(day("2026-12-05"));
    const items = dayItems([missed], day("2026-12-07"), day("2026-12-07"));
    expect(
      items.map((item) => [told(item.occurrence), item.overdueSince]),
    ).toEqual([["2026-12-11 planned", day("2026-12-05")]]);
    expect(dayItems([missed], day("2026-12-06"), day("2026-12-07"))).toEqual(
      [],
    );
  });

  it("never calls a missed weekday overdue", () => {
    const entry = {
      plan: GYM,
      timeline: timelineOf({
        plan: GYM,
        today: "2026-12-03",
        until: "2026-12-31",
      }),
    };
    expect(overdueSince(entry, day("2026-12-03"))).toBeNull();
  });

  it("shows a declined occurrence on the day it was declined, even when its own date is later", () => {
    const declined = storedOccurrence(TIDY, {
      dueOn: "2026-12-11",
      state: "declined",
      declinedOn: "2026-12-07",
      windowStart: "2026-12-08",
      windowEnd: "2026-12-14",
    });
    const timelines = [{ plan: TIDY, timeline: [declined] }];
    const today = day("2026-12-07");

    expect(
      dayItems(timelines, today, today).map((item) => [
        told(item.occurrence),
        item.overdueSince,
      ]),
    ).toEqual([["2026-12-11 declined", null]]);
    expect(dayItems(timelines, day("2026-12-11"), today)).toEqual([]);
    expect(dayItems(timelines, today, day("2026-12-09"))).toHaveLength(1);
    expect(shownInTheDayOn(declined)).toEqual(day("2026-12-07"));
    expect(shownOn(declined)).toEqual(day("2026-12-11"));
  });

  it("shows a declined occurrence of an earlier date on the day it was declined too", () => {
    const declined = storedOccurrence(TIDY, {
      dueOn: "2026-12-01",
      state: "declined",
      declinedOn: "2026-12-07",
      windowEnd: "2026-12-04",
    });
    const timelines = [{ plan: TIDY, timeline: [declined] }];

    expect(
      dayItems(timelines, day("2026-12-07"), day("2026-12-07")),
    ).toHaveLength(1);
    expect(dayItems(timelines, day("2026-12-01"), day("2026-12-07"))).toEqual(
      [],
    );
  });

  it("keeps a decline stored without its day on the date of its occurrence", () => {
    const declined = storedOccurrence(TIDY, {
      dueOn: "2026-12-11",
      state: "declined",
    });
    const timelines = [{ plan: TIDY, timeline: [declined] }];

    expect(shownInTheDayOn(declined)).toEqual(day("2026-12-11"));
    expect(
      dayItems(timelines, day("2026-12-11"), day("2026-12-12")),
    ).toHaveLength(1);
  });

  it("keeps the day of a done or a missed occurrence as it was", () => {
    const done = storedOccurrence(TIDY, {
      dueOn: "2026-12-11",
      state: "done",
      doneOn: "2026-12-09",
    });
    const missed = storedOccurrence(TIDY, {
      dueOn: "2026-12-01",
      state: "missed",
      windowEnd: "2026-12-04",
    });

    expect(shownInTheDayOn(done)).toEqual(day("2026-12-09"));
    expect(shownInTheDayOn(missed)).toEqual(day("2026-12-01"));
  });

  it("shows an occurrence done early on the day it was done", () => {
    const timeline = timelineOf({
      plan: TIDY,
      today: "2026-12-12",
      until: "2026-12-31",
      stored: [
        { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
        { dueOn: "2026-12-11", state: "done", doneOn: "2026-12-09" },
      ],
    });
    expect(
      dayItems(
        [{ plan: TIDY, timeline }],
        day("2026-12-09"),
        day("2026-12-12"),
      ).map((item) => told(item.occurrence)),
    ).toEqual(["2026-12-11 done on 2026-12-09"]);
  });
});

describe("statistics", () => {
  const gymTimeline = timelineOf({
    plan: GYM,
    today: "2026-12-30",
    evidence: { sessionDays: onDays("2026-12-01", "2026-12-08", "2026-12-22") },
    stored: [{ dueOn: "2026-12-29", state: "declined" }],
  });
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

  it("lists the periods of a goal with their amount and target", () => {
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
        formatCalendarDate(period.periodEnd),
        period.amount,
        period.target,
        period.state,
      ]),
    ).toEqual([
      ["2026-12-06", 120, 100, "done"],
      ["2026-12-13", 30, 100, "planned"],
    ]);
  });
});
