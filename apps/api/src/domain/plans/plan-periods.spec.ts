import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  type StoredSample,
  THREE_TIMES_A_WEEK,
  amountsOn,
  day,
  onDays,
  samplePlan,
  storedOccurrence,
  timeOfPeriod,
  timelineOf,
  timesA,
  told,
} from "../../../test/plan-samples.js";
import { formatCalendarDate } from "../calendar/calendar-date.js";
import type { Plan } from "./plan.js";
import type { PlanTimeline } from "./plan-day.js";
import {
  type PeriodFacts,
  periodOn,
  periodsIn,
  periodsOf,
  periodsWithin,
} from "./plan-periods.js";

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
const FIRST_WEEK_KEYS = ["2026-11-30", "2026-12-01", "2026-12-02"] as const;

const GYM_TIMES: PlanTimeline = {
  plan: GYM_THREE_TIMES,
  timeline: timelineOf({
    plan: GYM_THREE_TIMES,
    today: "2026-12-08",
    until: "2026-12-13",
    evidence: {
      sessionDays: onDays("2026-12-01", "2026-12-03", "2026-12-08"),
    },
  }),
};

const READING_RESULTS: PlanTimeline = {
  plan: READING,
  timeline: timelineOf({
    plan: READING,
    today: "2026-12-09",
    until: "2026-12-13",
    evidence: { pages: amountsOn({ "2026-12-01": 120, "2026-12-08": 30 }) },
  }),
};

function spanOf(period: PeriodFacts): string {
  return `${formatCalendarDate(period.from)} to ${formatCalendarDate(period.to)}`;
}

function figures(period: PeriodFacts) {
  return {
    span: spanOf(period),
    unit: period.unit,
    target: period.target,
    amount: period.amount,
    declined: period.declined,
    missed: period.missed,
    standing: period.standing,
    toActOn: period.toActOn === null ? null : told(period.toActOn),
  };
}

function firstWeekWith(
  ...states: readonly StoredSample["state"][]
): readonly PeriodFacts[] {
  return periodsIn(
    timelineOf({
      plan: VACUUM_THREE_TIMES,
      today: "2026-12-03",
      stored: states.map((state, index) =>
        timeOfPeriod(...FIRST_WEEK, {
          dueOn: FIRST_WEEK_KEYS[index] ?? "2026-12-03",
          state,
        }),
      ),
    }),
  );
}

describe("the periods of a routine counted in times", () => {
  it("are one entry per period, with the times asked for and the times done, declined and missed", () => {
    expect(GYM_TIMES.timeline.map(told)).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 done on 2026-12-03",
      "2026-12-02 missed",
      "2026-12-07 done on 2026-12-08",
      "2026-12-08 planned",
      "2026-12-09 planned",
    ]);
    expect(periodsIn(GYM_TIMES.timeline).map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "times",
        target: 3,
        amount: 2,
        declined: 0,
        missed: 1,
        standing: "missed",
        toActOn: null,
      },
      {
        span: "2026-12-07 to 2026-12-13",
        unit: "times",
        target: 3,
        amount: 1,
        declined: 0,
        missed: 0,
        standing: "open",
        toActOn: "2026-12-08 planned",
      },
    ]);
    expect(periodsIn(GYM_TIMES.timeline).map((period) => period.title)).toEqual(
      ["Workout", "Workout"],
    );
  });

  it("stay open while one time is open, whatever the others are", () => {
    expect(firstWeekWith("done", "declined").map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "times",
        target: 3,
        amount: 1,
        declined: 1,
        missed: 0,
        standing: "open",
        toActOn: "2026-12-02 planned",
      },
    ]);
    expect(firstWeekWith().map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "times",
        target: 3,
        amount: 0,
        declined: 0,
        missed: 0,
        standing: "open",
        toActOn: "2026-11-30 planned",
      },
    ]);
  });

  it("are missed once a time is missed and none is open", () => {
    expect(firstWeekWith("done", "missed", "declined").map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "times",
        target: 3,
        amount: 1,
        declined: 1,
        missed: 1,
        standing: "missed",
        toActOn: null,
      },
    ]);
  });

  it("are done when a time is done and none is open nor missed", () => {
    const standings = (...states: readonly StoredSample["state"][]) =>
      firstWeekWith(...states).map((period) => [
        period.standing,
        period.amount,
        period.declined,
      ]);
    expect(standings("done", "done", "done")).toEqual([["done", 3, 0]]);
    expect(standings("declined", "done", "declined")).toEqual([["done", 1, 2]]);
  });

  it("are reached on the day of the last time done, and only once every time is done", () => {
    const reachedOn = (
      ...times: readonly (readonly [StoredSample["state"], string?])[]
    ): readonly (string | null)[] =>
      periodsIn(
        timelineOf({
          plan: VACUUM_THREE_TIMES,
          today: "2026-12-06",
          stored: times.map(([state, doneOn], index) =>
            timeOfPeriod(...FIRST_WEEK, {
              dueOn: FIRST_WEEK_KEYS[index] ?? "2026-12-03",
              state,
              ...(doneOn === undefined ? {} : { doneOn }),
            }),
          ),
        }),
      ).map((period) =>
        period.reachedOn === null ? null : formatCalendarDate(period.reachedOn),
      );

    expect(
      reachedOn(
        ["done", "2026-12-04"],
        ["done", "2026-11-30"],
        ["done", "2026-12-02"],
      ),
    ).toEqual(["2026-12-04"]);
    expect(
      reachedOn(["done", "2026-12-01"], ["done", "2026-12-02"], ["declined"]),
    ).toEqual([null]);
    expect(
      reachedOn(["done", "2026-12-01"], ["done", "2026-12-02"], ["missed"]),
    ).toEqual([null]);
    expect(
      firstWeekWith("done", "done").map((period) => period.reachedOn),
    ).toEqual([null]);
  });

  it("are declined when every time was declined", () => {
    expect(
      firstWeekWith("declined", "declined", "declined").map(figures),
    ).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "times",
        target: 3,
        amount: 0,
        declined: 3,
        missed: 0,
        standing: "declined",
        toActOn: null,
      },
    ]);
  });

  it("start on the day the plan counts from when the first period is cut short", () => {
    expect(
      periodsIn(
        timelineOf({
          plan: { ...VACUUM_THREE_TIMES, activeFrom: day("2026-12-04") },
          today: "2026-12-04",
          until: "2026-12-13",
        }),
      ).map((period) => [spanOf(period), period.target]),
    ).toEqual([
      ["2026-12-04 to 2026-12-06", 2],
      ["2026-12-07 to 2026-12-13", 3],
    ]);
  });

  it("follow the periods of several weeks and of a month", () => {
    const everyTwoWeeks = timelineOf({
      plan: samplePlan({ rhythm: timesA(2, "week", 2) }),
      today: "2026-12-14",
      until: "2026-12-27",
    });
    expect(
      periodsIn(everyTwoWeeks).map((period) => [
        spanOf(period),
        period.target,
        period.standing,
      ]),
    ).toEqual([
      ["2026-12-01 to 2026-12-13", 2, "missed"],
      ["2026-12-14 to 2026-12-27", 2, "open"],
    ]);
    const twiceAMonth = timelineOf({
      plan: samplePlan({
        rhythm: timesA(2, "month"),
        activeFrom: day("2027-01-15"),
      }),
      today: "2027-02-01",
      until: "2027-02-28",
    });
    expect(
      periodsIn(twiceAMonth).map((period) => [
        spanOf(period),
        period.target,
        period.missed,
        period.standing,
      ]),
    ).toEqual([
      ["2027-01-15 to 2027-01-31", 2, 2, "missed"],
      ["2027-02-01 to 2027-02-28", 2, 0, "open"],
    ]);
  });

  it("leave out the occurrences that have a day of their own", () => {
    const onATuesday = storedOccurrence(samplePlan({ id: 5 }), {
      dueOn: "2026-11-24",
      state: "done",
      doneOn: "2026-11-24",
    });
    expect(periodsIn([onATuesday])).toEqual([]);
    expect(periodsIn([onATuesday, ...GYM_TIMES.timeline]).map(spanOf)).toEqual([
      "2026-11-30 to 2026-12-06",
      "2026-12-07 to 2026-12-13",
    ]);
  });
});

describe("the periods of a routine counted in an amount", () => {
  it("are one entry per result, with its amount, its target and the result to act on", () => {
    expect(periodsIn(READING_RESULTS.timeline).map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "pages",
        target: 100,
        amount: 120,
        declined: 0,
        missed: 0,
        standing: "done",
        toActOn: "2026-12-06 done on 2026-12-01",
      },
      {
        span: "2026-12-07 to 2026-12-13",
        unit: "pages",
        target: 100,
        amount: 30,
        declined: 0,
        missed: 0,
        standing: "open",
        toActOn: "2026-12-13 planned",
      },
    ]);
    expect(
      periodsIn(READING_RESULTS.timeline).map((period) => period.title),
    ).toEqual(["Read", "Read"]);
    expect(
      periodsIn(READING_RESULTS.timeline).map((period) =>
        period.reachedOn === null ? null : formatCalendarDate(period.reachedOn),
      ),
    ).toEqual(["2026-12-01", null]);
  });

  it("stand as their result stands: missed or declined", () => {
    const missed = periodsIn(
      timelineOf({
        plan: READING,
        today: "2026-12-07",
        until: "2026-12-06",
        evidence: { pages: amountsOn({ "2026-12-01": 30 }) },
      }),
    );
    expect(missed.map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "pages",
        target: 100,
        amount: 30,
        declined: 0,
        missed: 1,
        standing: "missed",
        toActOn: "2026-12-06 missed",
      },
    ]);
    const declined = periodsIn(
      timelineOf({
        plan: READING,
        today: "2026-12-03",
        stored: [
          { dueOn: "2026-12-06", state: "declined", windowStart: "2026-11-30" },
        ],
      }),
    );
    expect(declined.map(figures)).toEqual([
      {
        span: "2026-11-30 to 2026-12-06",
        unit: "pages",
        target: 100,
        amount: 0,
        declined: 1,
        missed: 0,
        standing: "declined",
        toActOn: "2026-12-06 declined",
      },
    ]);
  });

  it("carry the prorated target of a first period cut short", () => {
    expect(
      periodsIn(
        timelineOf({
          plan: { ...READING, activeFrom: day("2026-12-03") },
          today: "2026-12-05",
          until: "2026-12-13",
          evidence: { pages: amountsOn({ "2026-12-04": 20 }) },
        }),
      ).map((period) => [spanOf(period), period.target, period.amount]),
    ).toEqual([
      ["2026-12-03 to 2026-12-06", 58, 20],
      ["2026-12-07 to 2026-12-13", 100, 0],
    ]);
  });
});

describe("the periods of several plans", () => {
  const timelines = [GYM_TIMES, READING_RESULTS];
  const within = (from: string, to: string) =>
    periodsWithin(timelines, { from: day(from), to: day(to) }).map((period) => [
      period.plan.id,
      spanOf(period),
    ]);

  it("carry their plan", () => {
    expect(
      periodsOf(GYM_TIMES).map((period) => [
        period.plan,
        spanOf(period),
        period.standing,
      ]),
    ).toEqual([
      [GYM_THREE_TIMES, "2026-11-30 to 2026-12-06", "missed"],
      [GYM_THREE_TIMES, "2026-12-07 to 2026-12-13", "open"],
    ]);
    expect(periodsOf({ plan: READING, timeline: [] })).toEqual([]);
  });

  it("are those that touch a span, plan after plan", () => {
    expect(within("2026-12-06", "2026-12-06")).toEqual([
      [5, "2026-11-30 to 2026-12-06"],
      [3, "2026-11-30 to 2026-12-06"],
    ]);
    expect(within("2026-12-06", "2026-12-07")).toEqual([
      [5, "2026-11-30 to 2026-12-06"],
      [5, "2026-12-07 to 2026-12-13"],
      [3, "2026-11-30 to 2026-12-06"],
      [3, "2026-12-07 to 2026-12-13"],
    ]);
    expect(within("2026-11-01", "2026-11-30")).toEqual([
      [5, "2026-11-30 to 2026-12-06"],
      [3, "2026-11-30 to 2026-12-06"],
    ]);
    expect(within("2026-12-13", "2027-01-31")).toEqual([
      [5, "2026-12-07 to 2026-12-13"],
      [3, "2026-12-07 to 2026-12-13"],
    ]);
  });

  it("are none outside the periods", () => {
    expect(within("2026-11-01", "2026-11-29")).toEqual([]);
    expect(within("2026-12-14", "2026-12-20")).toEqual([]);
  });

  it("give the period a day falls in, or none", () => {
    const on = (entry: PlanTimeline, date: string) => {
      const period = periodOn(entry, day(date));
      return period === null ? null : spanOf(period);
    };
    expect(on(GYM_TIMES, "2026-11-30")).toBe("2026-11-30 to 2026-12-06");
    expect(on(GYM_TIMES, "2026-12-06")).toBe("2026-11-30 to 2026-12-06");
    expect(on(GYM_TIMES, "2026-12-09")).toBe("2026-12-07 to 2026-12-13");
    expect(on(READING_RESULTS, "2026-12-13")).toBe("2026-12-07 to 2026-12-13");
    expect(on(GYM_TIMES, "2026-11-29")).toBeNull();
    expect(on(GYM_TIMES, "2026-12-14")).toBeNull();
    expect(periodOn(GYM_TIMES, day("2026-12-09"))?.plan).toBe(GYM_THREE_TIMES);
  });

  it("give no period before the day a plan counts from in a first period cut short", () => {
    const startedOnFriday: Plan = {
      ...VACUUM_THREE_TIMES,
      activeFrom: day("2026-12-04"),
    };
    const entry = {
      plan: startedOnFriday,
      timeline: timelineOf({ plan: startedOnFriday, today: "2026-12-04" }),
    };
    expect(periodOn(entry, day("2026-12-03"))).toBeNull();
    expect(periodOn(entry, day("2026-12-04"))?.target).toBe(2);
  });
});
