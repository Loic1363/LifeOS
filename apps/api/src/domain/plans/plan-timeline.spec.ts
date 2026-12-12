import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  ONCE_A_MONTH,
  ONCE_A_WEEK,
  ONCE_EVERY_TWO_WEEKS,
  THREE_TIMES_A_WEEK,
  TUESDAY_EVENING,
  type TimelineSample,
  amountsOn,
  day,
  onDays,
  onWeekdays,
  samplePlan,
  timeOfPeriod,
  timelineInput,
  timelineOf,
  timesA,
  toldAll,
  windowOf,
} from "../../../test/plan-samples.js";
import { formatCalendarDate } from "../calendar/calendar-date.js";
import {
  type PlanOccurrence,
  hasItsOwnDay,
  isOneTimeOfAPeriod,
  isPeriodResult,
  isSettledState,
} from "./occurrence.js";
import type { Plan } from "./plan.js";
import type { PlanCategory } from "./plan-rhythm.js";
import { planTimeline, proratedAmount } from "./plan-timeline.js";

const GYM_ON_TUESDAY: Plan = samplePlan({
  category: "gym",
  name: "Home routine",
  rhythm: TUESDAY_EVENING,
});

const RUN_ON_SATURDAY: Plan = samplePlan({
  category: "running",
  name: "Long run",
  rhythm: onWeekdays([6]),
  targetKm: 8,
});

const READING: Plan = samplePlan({
  category: "reading",
  name: "Read",
  rhythm: HUNDRED_PAGES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

const TIDY_THREE_TIMES: Plan = samplePlan({
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

const GYM_THREE_TIMES: Plan = samplePlan({
  category: "gym",
  name: "Home routine",
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

const RUN_THREE_TIMES: Plan = samplePlan({
  category: "running",
  name: "Run",
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

const FIRST_WEEK = ["2026-11-30", "2026-12-06"] as const;

function keyed(occurrence: PlanOccurrence): readonly string[] {
  return [
    formatCalendarDate(occurrence.dueOn),
    windowOf(occurrence),
    formatCalendarDate(occurrence.plannedOn),
  ];
}

function timesAsked(
  timeline: readonly PlanOccurrence[],
): readonly (number | undefined)[] {
  return timeline.map((occurrence) => occurrence.snapshot.goal?.amount);
}

function storedAsSettled(sample: TimelineSample): readonly PlanOccurrence[] {
  return timelineOf(sample)
    .filter((occurrence) => isSettledState(occurrence.state))
    .map((occurrence) => ({ ...occurrence, stored: true }));
}

describe("a routine on fixed days", () => {
  it("has one occurrence per chosen weekday with its time window", () => {
    const timeline = timelineOf({
      plan: GYM_ON_TUESDAY,
      today: "2026-12-01",
      until: "2026-12-16",
    });
    expect(toldAll(timeline)).toEqual([
      "2026-12-01 planned",
      "2026-12-08 planned",
      "2026-12-15 planned",
    ]);
    expect(timeline[0]?.snapshot).toEqual({
      title: "Home routine",
      startMinute: 1140,
      endMinute: 1200,
      targetKm: null,
      goal: null,
    });
    expect(timeline.every(hasItsOwnDay)).toBe(true);
    expect(timeline.map(keyed)).toEqual([
      ["2026-12-01", "2026-12-01 to 2026-12-01", "2026-12-01"],
      ["2026-12-08", "2026-12-08 to 2026-12-08", "2026-12-08"],
      ["2026-12-15", "2026-12-15 to 2026-12-15", "2026-12-15"],
    ]);
  });

  it("lists every chosen weekday from the day the plan counts from", () => {
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({
            rhythm: onWeekdays([1, 4, 6]),
            activeFrom: day("2026-12-03"),
          }),
          today: "2026-12-03",
          until: "2026-12-12",
        }),
      ),
    ).toEqual([
      "2026-12-03 planned",
      "2026-12-05 planned",
      "2026-12-07 planned",
      "2026-12-10 planned",
      "2026-12-12 planned",
    ]);
  });

  it("is validated by a gym session that day and missed the day after otherwise", () => {
    const timeline = timelineOf({
      plan: GYM_ON_TUESDAY,
      today: "2026-12-10",
      until: "2026-12-15",
      evidence: { sessionDays: onDays("2026-12-01", "2026-12-09") },
    });
    expect(toldAll(timeline)).toEqual([
      "2026-12-01 done on 2026-12-01",
      "2026-12-08 missed",
      "2026-12-15 planned",
    ]);
    expect(timeline.map((occurrence) => occurrence.resolvedBy)).toEqual([
      "automatic",
      "automatic",
      null,
    ]);
  });

  it("keeps today's occurrence planned until the day is over", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_ON_TUESDAY,
          today: "2026-12-08",
          stored: [],
          historyFrom: "2026-12-08",
        }),
      ),
    ).toEqual(["2026-12-08 planned"]);
    expect(
      toldAll(
        timelineOf({
          plan: GYM_ON_TUESDAY,
          today: "2026-12-09",
          stored: [],
          historyFrom: "2026-12-08",
        }),
      ),
    ).toEqual(["2026-12-08 missed"]);
  });

  it("is validated by a run that reaches the distance as it is shown", () => {
    const withRuns = (runs: Readonly<Record<string, number>>) =>
      toldAll(
        timelineOf({
          plan: RUN_ON_SATURDAY,
          today: "2026-12-07",
          evidence: { runs: amountsOn(runs) },
        }),
      );
    expect(withRuns({ "2026-12-05": 7.96 })).toEqual([
      "2026-12-05 done on 2026-12-05",
    ]);
    expect(withRuns({ "2026-12-05": 7.94 })).toEqual(["2026-12-05 missed"]);
    expect(withRuns({ "2026-12-04": 12 })).toEqual(["2026-12-05 missed"]);
  });

  it("takes any run when the plan has no distance", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...RUN_ON_SATURDAY, targetKm: null },
          today: "2026-12-07",
          evidence: { runs: amountsOn({ "2026-12-05": 2 }) },
        }),
      ),
    ).toEqual(["2026-12-05 done on 2026-12-05"]);
  });

  it("never validates a home, reading, series or other routine by itself", () => {
    const byHand: readonly PlanCategory[] = [
      "home",
      "reading",
      "series",
      "other",
    ];
    for (const category of byHand) {
      expect(
        toldAll(
          timelineOf({
            plan: samplePlan({ category, rhythm: TUESDAY_EVENING }),
            today: "2026-12-03",
            evidence: {
              sessionDays: onDays("2026-12-01"),
              runs: amountsOn({ "2026-12-01": 10 }),
              pages: amountsOn({ "2026-12-01": 50 }),
              episodes: amountsOn({ "2026-12-01": 2 }),
              books: amountsOn({ "2026-12-01": 1 }),
            },
          }),
        ),
      ).toEqual(["2026-12-01 missed"]);
    }
  });

  it("has nothing after its end date", () => {
    const until = (endsOn: string) =>
      toldAll(
        timelineOf({
          plan: {
            ...GYM_ON_TUESDAY,
            rhythm: { ...TUESDAY_EVENING, endsOn: day(endsOn) },
          },
          today: "2026-12-01",
          until: "2026-12-31",
        }),
      );
    expect(until("2026-12-15")).toEqual([
      "2026-12-01 planned",
      "2026-12-08 planned",
      "2026-12-15 planned",
    ]);
    expect(until("2026-12-14")).toEqual([
      "2026-12-01 planned",
      "2026-12-08 planned",
    ]);
  });

  it("comes back every 2 weeks from its first day", () => {
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({ rhythm: onWeekdays([2], { everyWeeks: 2 }) }),
          today: "2026-12-01",
          until: "2027-01-05",
        }),
      ),
    ).toEqual([
      "2026-12-01 planned",
      "2026-12-15 planned",
      "2026-12-29 planned",
    ]);
  });

  it("counts the weeks from the week of the first chosen weekday on or after its start", () => {
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({ rhythm: onWeekdays([1], { everyWeeks: 2 }) }),
          today: "2026-12-01",
          until: "2027-01-05",
        }),
      ),
    ).toEqual([
      "2026-12-07 planned",
      "2026-12-21 planned",
      "2027-01-04 planned",
    ]);
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({ rhythm: onWeekdays([1, 4], { everyWeeks: 2 }) }),
          today: "2026-12-01",
          until: "2026-12-31",
        }),
      ),
    ).toEqual([
      "2026-12-03 planned",
      "2026-12-14 planned",
      "2026-12-17 planned",
      "2026-12-28 planned",
      "2026-12-31 planned",
    ]);
  });

  it("shows a postponed occurrence at its new day and leaves the next ones on their days", () => {
    const timeline = timelineOf({
      plan: GYM_ON_TUESDAY,
      today: "2026-12-02",
      until: "2026-12-15",
      stored: [
        {
          dueOn: "2026-12-01",
          state: "postponed",
          plannedOn: "2026-12-03",
          windowStart: "2026-12-01",
        },
      ],
    });
    expect(toldAll(timeline)).toEqual([
      "2026-12-01 postponed",
      "2026-12-08 planned",
      "2026-12-15 planned",
    ]);
    expect(timeline[0] && formatCalendarDate(timeline[0].plannedOn)).toBe(
      "2026-12-03",
    );
  });
});

describe("a routine counted in times", () => {
  it("has one occurrence per time of each period, keyed by a free day of the period", () => {
    const timeline = timelineOf({
      plan: TIDY_THREE_TIMES,
      today: "2026-11-30",
      until: "2026-12-13",
    });
    expect(timeline.map(keyed)).toEqual([
      ["2026-11-30", "2026-11-30 to 2026-12-06", "2026-12-06"],
      ["2026-12-01", "2026-11-30 to 2026-12-06", "2026-12-06"],
      ["2026-12-02", "2026-11-30 to 2026-12-06", "2026-12-06"],
      ["2026-12-07", "2026-12-07 to 2026-12-13", "2026-12-13"],
      ["2026-12-08", "2026-12-07 to 2026-12-13", "2026-12-13"],
      ["2026-12-09", "2026-12-07 to 2026-12-13", "2026-12-13"],
    ]);
    expect(timeline.every(isOneTimeOfAPeriod)).toBe(true);
    expect(timeline.some(hasItsOwnDay)).toBe(false);
    expect(timeline.some(isPeriodResult)).toBe(false);
    expect(timeline[0]?.snapshot).toEqual({
      title: "Tidy the room",
      startMinute: null,
      endMinute: null,
      targetKm: null,
      goal: { period: "week", unit: "times", amount: 3 },
    });
    expect(
      timeline.every(
        (occurrence) =>
          occurrence.state === "planned" &&
          occurrence.resolvedBy === null &&
          !occurrence.stored,
      ),
    ).toBe(true);
  });

  it("prorates the first period from the day the plan counts from, rounded up", () => {
    const startedOnFriday = timelineOf({
      plan: { ...TIDY_THREE_TIMES, activeFrom: day("2026-12-04") },
      today: "2026-12-04",
      until: "2026-12-13",
    });
    expect(startedOnFriday.map(keyed)).toEqual([
      ["2026-12-04", "2026-12-04 to 2026-12-06", "2026-12-06"],
      ["2026-12-05", "2026-12-04 to 2026-12-06", "2026-12-06"],
      ["2026-12-07", "2026-12-07 to 2026-12-13", "2026-12-13"],
      ["2026-12-08", "2026-12-07 to 2026-12-13", "2026-12-13"],
      ["2026-12-09", "2026-12-07 to 2026-12-13", "2026-12-13"],
    ]);
    expect(timesAsked(startedOnFriday)).toEqual([2, 2, 3, 3, 3]);
  });

  it("asks for one time at least in a first period cut short", () => {
    const startedOnSunday = timelineOf({
      plan: { ...TIDY_THREE_TIMES, activeFrom: day("2026-12-06") },
      today: "2026-12-06",
    });
    expect(startedOnSunday.map(keyed)).toEqual([
      ["2026-12-06", "2026-12-06 to 2026-12-06", "2026-12-06"],
    ]);
    expect(timesAsked(startedOnSunday)).toEqual([1]);
    expect(
      timesAsked(
        timelineOf({
          plan: samplePlan({
            rhythm: ONCE_A_WEEK,
            activeFrom: day("2026-12-06"),
          }),
          today: "2026-12-06",
        }),
      ),
    ).toEqual([1]);
    const week = { from: day("2026-11-30"), to: day("2026-12-06") };
    expect(proratedAmount(timesA(3), week, day("2026-11-30"))).toBe(3);
    expect(proratedAmount(timesA(3), week, day("2026-12-01"))).toBe(3);
    expect(proratedAmount(timesA(3), week, day("2026-12-03"))).toBe(2);
    expect(proratedAmount(timesA(3), week, day("2026-12-05"))).toBe(1);
    expect(proratedAmount(timesA(7), week, day("2026-12-04"))).toBe(3);
  });

  it("validates one time per day with a gym session, in the order of the days", () => {
    const timeline = timelineOf({
      plan: GYM_THREE_TIMES,
      today: "2026-12-04",
      evidence: { sessionDays: onDays("2026-12-03", "2026-12-01") },
    });
    expect(toldAll(timeline)).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 done on 2026-12-03",
      "2026-12-02 planned",
    ]);
    expect(timeline.map((occurrence) => occurrence.resolvedBy)).toEqual([
      "automatic",
      "automatic",
      null,
    ]);
  });

  it("validates no more times than the period asks for", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_THREE_TIMES,
          today: "2026-12-04",
          evidence: {
            sessionDays: onDays(
              "2026-11-30",
              "2026-12-01",
              "2026-12-02",
              "2026-12-03",
            ),
          },
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-11-30",
      "2026-12-01 done on 2026-12-01",
      "2026-12-02 done on 2026-12-02",
    ]);
  });

  it("leaves out a session from before the day the plan counts from", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...GYM_THREE_TIMES, activeFrom: day("2026-12-02") },
          today: "2026-12-04",
          evidence: { sessionDays: onDays("2026-12-01", "2026-12-03") },
        }),
      ),
    ).toEqual([
      "2026-12-02 done on 2026-12-03",
      "2026-12-03 planned",
      "2026-12-04 planned",
    ]);
  });

  it("validates one time per run, two runs of one day counting twice", () => {
    expect(
      toldAll(
        timelineOf({
          plan: RUN_THREE_TIMES,
          today: "2026-12-04",
          evidence: {
            runs: [
              ...amountsOn({ "2026-12-01": 5 }),
              ...amountsOn({ "2026-12-01": 6 }),
            ],
          },
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 done on 2026-12-01",
      "2026-12-02 planned",
    ]);
  });

  it("only counts the runs that reach the distance when the plan has one", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...RUN_THREE_TIMES, targetKm: 8 },
          today: "2026-12-04",
          evidence: {
            runs: amountsOn({
              "2026-12-01": 5,
              "2026-12-02": 7.96,
              "2026-12-03": 7.94,
            }),
          },
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-12-02",
      "2026-12-01 planned",
      "2026-12-02 planned",
    ]);
  });

  it("stays open while its period runs and is missed once the period has ended", () => {
    expect(
      toldAll(timelineOf({ plan: TIDY_THREE_TIMES, today: "2026-12-06" })),
    ).toEqual([
      "2026-11-30 planned",
      "2026-12-01 planned",
      "2026-12-02 planned",
    ]);
    const ended = timelineOf({ plan: TIDY_THREE_TIMES, today: "2026-12-07" });
    expect(toldAll(ended)).toEqual([
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
      "2026-12-07 planned",
      "2026-12-08 planned",
      "2026-12-09 planned",
    ]);
    expect(ended.map((occurrence) => occurrence.resolvedBy)).toEqual([
      "automatic",
      "automatic",
      "automatic",
      null,
      null,
      null,
    ]);
  });

  it("misses the times left when the sessions of the period were too few", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_THREE_TIMES,
          today: "2026-12-07",
          until: "2026-12-06",
          evidence: { sessionDays: onDays("2026-12-05") },
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-12-05",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
  });

  it("never validates a home, reading, series or other time by itself", () => {
    const byHand: readonly PlanCategory[] = [
      "home",
      "reading",
      "series",
      "other",
    ];
    for (const category of byHand) {
      expect(
        toldAll(
          timelineOf({
            plan: { ...TIDY_THREE_TIMES, category },
            today: "2026-12-04",
            evidence: {
              sessionDays: onDays("2026-12-01"),
              runs: amountsOn({ "2026-12-01": 10 }),
              pages: amountsOn({ "2026-12-01": 50 }),
              episodes: amountsOn({ "2026-12-01": 2 }),
              books: amountsOn({ "2026-12-01": 1 }),
            },
          }),
        ),
      ).toEqual([
        "2026-11-30 planned",
        "2026-12-01 planned",
        "2026-12-02 planned",
      ]);
    }
  });

  it("does not count twice the session of a day a time was marked done by hand", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_THREE_TIMES,
          today: "2026-12-03",
          evidence: { sessionDays: onDays("2026-12-01", "2026-12-02") },
          stored: [
            timeOfPeriod(...FIRST_WEEK, {
              dueOn: "2026-11-30",
              state: "done",
              doneOn: "2026-12-02",
            }),
          ],
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-12-02",
      "2026-12-01 done on 2026-12-01",
      "2026-12-02 planned",
    ]);
  });

  it("counts a time done by hand on a day without a session next to the sessions", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_THREE_TIMES,
          today: "2026-12-03",
          evidence: { sessionDays: onDays("2026-12-01", "2026-12-02") },
          stored: [
            timeOfPeriod(...FIRST_WEEK, {
              dueOn: "2026-11-30",
              state: "done",
              doneOn: "2026-12-03",
            }),
          ],
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-12-03",
      "2026-12-01 done on 2026-12-01",
      "2026-12-02 done on 2026-12-02",
    ]);
  });

  it("gives a time changed by hand one of the places of its period", () => {
    const doneAndDeclined = [
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-11-30",
      }),
      timeOfPeriod(...FIRST_WEEK, {
        dueOn: "2026-12-01",
        state: "declined",
        declinedOn: "2026-12-02",
      }),
    ];
    expect(
      toldAll(
        timelineOf({
          plan: TIDY_THREE_TIMES,
          today: "2026-12-03",
          stored: doneAndDeclined,
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-11-30",
      "2026-12-01 declined",
      "2026-12-02 planned",
    ]);
    expect(
      toldAll(
        timelineOf({
          plan: TIDY_THREE_TIMES,
          today: "2026-12-03",
          stored: [
            ...doneAndDeclined,
            timeOfPeriod(...FIRST_WEEK, {
              dueOn: "2026-12-02",
              state: "done",
              doneOn: "2026-12-03",
            }),
          ],
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-11-30",
      "2026-12-01 declined",
      "2026-12-02 done on 2026-12-03",
    ]);
  });

  it("keeps a time set as not done by hand among the times of its period", () => {
    const timeline = timelineOf({
      plan: TIDY_THREE_TIMES,
      today: "2026-12-08",
      until: "2026-12-06",
      stored: [
        timeOfPeriod(...FIRST_WEEK, { dueOn: "2026-11-30", state: "missed" }),
      ],
    });
    expect(toldAll(timeline)).toEqual([
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
    expect(timeline.map((occurrence) => occurrence.resolvedBy)).toEqual([
      "manual",
      "automatic",
      "automatic",
    ]);
  });

  it("gives the same times when computed again from what was stored", () => {
    const sample: TimelineSample = {
      plan: GYM_THREE_TIMES,
      today: "2026-12-08",
      evidence: { sessionDays: onDays("2026-12-01", "2026-12-03") },
    };
    const first = timelineOf(sample);
    expect(toldAll(first)).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 done on 2026-12-03",
      "2026-12-02 missed",
      "2026-12-07 planned",
      "2026-12-08 planned",
      "2026-12-09 planned",
    ]);
    const again = planTimeline({
      ...timelineInput(sample),
      stored: storedAsSettled(sample),
    });
    expect(toldAll(again)).toEqual(toldAll(first));
    expect(again.map(keyed)).toEqual(first.map(keyed));
  });

  it("counts again the automatic times of a period that ended 30 days ago at most", () => {
    const sample: TimelineSample = {
      plan: GYM_THREE_TIMES,
      today: "2026-12-08",
      until: "2026-12-06",
      evidence: { sessionDays: onDays("2026-12-01", "2026-12-03") },
    };
    const stored = storedAsSettled(sample);
    const withSessions = (...sessions: readonly string[]) =>
      toldAll(
        planTimeline({
          ...timelineInput({
            ...sample,
            evidence: { sessionDays: onDays(...sessions) },
          }),
          stored,
        }),
      );
    expect(withSessions("2026-12-01", "2026-12-03", "2026-12-05")).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 done on 2026-12-03",
      "2026-12-02 done on 2026-12-05",
    ]);
    expect(withSessions("2026-12-03")).toEqual([
      "2026-11-30 done on 2026-12-03",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
    expect(withSessions()).toEqual([
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
  });

  it("leaves the automatic times alone once their period ended more than 30 days ago", () => {
    const on = (today: string) =>
      toldAll(
        timelineOf({
          plan: { ...GYM_THREE_TIMES, pausedOn: day("2026-12-07") },
          today,
          evidence: { sessionDays: onDays("2026-12-01") },
          stored: ["2026-11-30", "2026-12-01", "2026-12-02"].map((dueOn) =>
            timeOfPeriod(...FIRST_WEEK, {
              dueOn,
              state: "missed",
              resolvedBy: "automatic",
            }),
          ),
        }),
      );
    expect(on("2027-01-05")).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
    expect(on("2027-01-06")).toEqual([
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ]);
  });

  it("leaves the times stored before a change of rhythm untouched and out of the new count", () => {
    const timeline = timelineOf({
      plan: { ...GYM_THREE_TIMES, activeFrom: day("2026-12-03") },
      today: "2026-12-04",
      evidence: { sessionDays: onDays("2026-12-04") },
      stored: [
        timeOfPeriod(...FIRST_WEEK, {
          dueOn: "2026-11-30",
          state: "done",
          doneOn: "2026-12-01",
          resolvedBy: "automatic",
        }),
        timeOfPeriod(...FIRST_WEEK, {
          dueOn: "2026-12-01",
          state: "declined",
          declinedOn: "2026-12-02",
        }),
      ],
    });
    expect(toldAll(timeline)).toEqual([
      "2026-11-30 done on 2026-12-01",
      "2026-12-01 declined",
      "2026-12-03 done on 2026-12-04",
      "2026-12-04 planned",
    ]);
    expect(timeline.map(windowOf)).toEqual([
      "2026-11-30 to 2026-12-06",
      "2026-11-30 to 2026-12-06",
      "2026-12-03 to 2026-12-06",
      "2026-12-03 to 2026-12-06",
    ]);
    expect(timeline.map((occurrence) => occurrence.stored)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("counts over periods of 2 weeks that start at the week the plan counts from", () => {
    const timeline = timelineOf({
      plan: samplePlan({ rhythm: ONCE_EVERY_TWO_WEEKS }),
      today: "2026-12-14",
      until: "2026-12-31",
    });
    expect(timeline.map(keyed)).toEqual([
      ["2026-12-01", "2026-12-01 to 2026-12-13", "2026-12-13"],
      ["2026-12-14", "2026-12-14 to 2026-12-27", "2026-12-27"],
      ["2026-12-28", "2026-12-28 to 2027-01-10", "2027-01-10"],
    ]);
    expect(toldAll(timeline)).toEqual([
      "2026-12-01 missed",
      "2026-12-14 planned",
      "2026-12-28 planned",
    ]);
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({
            category: "gym",
            rhythm: timesA(4, "week", 2),
            activeFrom: day("2026-11-30"),
          }),
          today: "2026-12-13",
          evidence: { sessionDays: onDays("2026-12-02", "2026-12-12") },
        }),
      ),
    ).toEqual([
      "2026-11-30 done on 2026-12-02",
      "2026-12-01 done on 2026-12-12",
      "2026-12-02 planned",
      "2026-12-03 planned",
    ]);
  });

  it("counts over calendar months of every length", () => {
    const twiceAMonth = samplePlan({
      rhythm: timesA(2, "month"),
      activeFrom: day("2027-01-15"),
    });
    const timeline = timelineOf({
      plan: twiceAMonth,
      today: "2027-02-01",
      until: "2027-03-31",
    });
    expect(timeline.map(keyed)).toEqual([
      ["2027-01-15", "2027-01-15 to 2027-01-31", "2027-01-31"],
      ["2027-01-16", "2027-01-15 to 2027-01-31", "2027-01-31"],
      ["2027-02-01", "2027-02-01 to 2027-02-28", "2027-02-28"],
      ["2027-02-02", "2027-02-01 to 2027-02-28", "2027-02-28"],
      ["2027-03-01", "2027-03-01 to 2027-03-31", "2027-03-31"],
      ["2027-03-02", "2027-03-01 to 2027-03-31", "2027-03-31"],
    ]);
    expect(toldAll(timeline).slice(0, 3)).toEqual([
      "2027-01-15 missed",
      "2027-01-16 missed",
      "2027-02-01 planned",
    ]);
    expect(timeline[0]?.snapshot.goal).toEqual({
      period: "month",
      unit: "times",
      amount: 2,
    });
    expect(
      timelineOf({
        plan: samplePlan({
          rhythm: ONCE_A_MONTH,
          activeFrom: day("2028-02-20"),
        }),
        today: "2028-02-20",
      }).map(keyed),
    ).toEqual([["2028-02-20", "2028-02-20 to 2028-02-29", "2028-02-29"]]);
  });

  it("has no time for a period that ends after the last active day of a paused or archived plan", () => {
    const stopped = (changes: Partial<Plan>) =>
      toldAll(
        timelineOf({
          plan: { ...TIDY_THREE_TIMES, ...changes },
          today: "2026-12-20",
          until: "2026-12-31",
        }),
      );
    const firstWeekOnly = [
      "2026-11-30 missed",
      "2026-12-01 missed",
      "2026-12-02 missed",
    ];
    expect(stopped({ pausedOn: day("2026-12-09") })).toEqual(firstWeekOnly);
    expect(stopped({ archivedOn: day("2026-12-07") })).toEqual(firstWeekOnly);
    expect(stopped({ pausedOn: day("2026-12-06") })).toEqual([]);
    expect(stopped({ archivedOn: day("2026-12-03") })).toEqual([]);
  });

  it("keeps the times a session validated in the period a plan was paused in", () => {
    const timeline = timelineOf({
      plan: { ...GYM_THREE_TIMES, pausedOn: day("2026-12-09") },
      today: "2026-12-20",
      until: "2026-12-31",
      stored: [
        timeOfPeriod("2026-12-07", "2026-12-13", {
          dueOn: "2026-12-07",
          state: "done",
          doneOn: "2026-12-07",
          resolvedBy: "automatic",
        }),
      ],
      evidence: { sessionDays: onDays("2026-12-07") },
    });
    expect(toldAll(timeline).at(-1)).toBe("2026-12-07 done on 2026-12-07");
  });

  it("counts nothing before the day the plans history was last reset", () => {
    const timeline = timelineOf({
      plan: GYM_THREE_TIMES,
      today: "2026-12-16",
      historyFrom: "2026-12-10",
      evidence: { sessionDays: onDays("2026-12-08", "2026-12-11") },
    });
    expect(toldAll(timeline)).toEqual([
      "2026-12-10 done on 2026-12-11",
      "2026-12-11 missed",
      "2026-12-14 planned",
      "2026-12-15 planned",
      "2026-12-16 planned",
    ]);
    expect(timeline.map(windowOf).slice(0, 3)).toEqual([
      "2026-12-10 to 2026-12-13",
      "2026-12-10 to 2026-12-13",
      "2026-12-14 to 2026-12-20",
    ]);
    expect(timesAsked(timeline)).toEqual([2, 2, 3, 3, 3]);
  });
});

describe("a routine counted in an amount", () => {
  it("has one result per period, on the last day of the period", () => {
    const timeline = timelineOf({
      plan: READING,
      today: "2026-11-30",
      until: "2026-12-13",
    });
    expect(timeline.map(keyed)).toEqual([
      ["2026-12-06", "2026-11-30 to 2026-12-06", "2026-12-06"],
      ["2026-12-13", "2026-12-07 to 2026-12-13", "2026-12-13"],
    ]);
    expect(timeline.every(isPeriodResult)).toBe(true);
    expect(timeline.some(isOneTimeOfAPeriod)).toBe(false);
    expect(timeline.some(hasItsOwnDay)).toBe(false);
    expect(timeline[0]?.snapshot.goal).toEqual({
      period: "week",
      unit: "pages",
      amount: 100,
    });
  });

  it("is reached on the day its amount is reached", () => {
    const timeline = timelineOf({
      plan: READING,
      today: "2026-12-04",
      evidence: {
        pages: amountsOn({ "2026-12-01": 40, "2026-12-03": 70 }),
      },
    });
    expect(toldAll(timeline)).toEqual(["2026-12-06 done on 2026-12-03"]);
    expect(timeline[0]?.amount).toBe(110);
  });

  it("shows its progress while the period runs and is missed when it ends below", () => {
    const pages = amountsOn({ "2026-12-01": 30 });
    const running = timelineOf({
      plan: READING,
      today: "2026-12-06",
      evidence: { pages },
    });
    expect(toldAll(running)).toEqual(["2026-12-06 planned"]);
    expect(running[0]?.amount).toBe(30);
    const ended = timelineOf({
      plan: READING,
      today: "2026-12-07",
      until: "2026-12-13",
      evidence: { pages },
    });
    expect(toldAll(ended)).toEqual(["2026-12-06 missed", "2026-12-13 planned"]);
    expect(ended.map((occurrence) => occurrence.amount)).toEqual([30, 0]);
  });

  it("prorates the first period when the plan starts within it", () => {
    const startedOnThursday = { ...READING, activeFrom: day("2026-12-03") };
    const timeline = timelineOf({
      plan: startedOnThursday,
      today: "2026-12-05",
      until: "2026-12-13",
      evidence: {
        pages: amountsOn({ "2026-12-01": 90, "2026-12-04": 20 }),
      },
    });
    expect(
      timeline.map((occurrence) => [
        formatCalendarDate(occurrence.windowStart),
        occurrence.snapshot.goal?.amount,
        occurrence.amount,
      ]),
    ).toEqual([
      ["2026-12-03", 58, 20],
      ["2026-12-07", 100, 0],
    ]);
  });

  it("rounds a prorated distance to a tenth and keeps whole units whole", () => {
    const week = { from: day("2026-11-30"), to: day("2026-12-06") };
    expect(
      proratedAmount(
        { unit: "kilometres", amount: 20 },
        week,
        day("2026-12-04"),
      ),
    ).toBe(8.6);
    expect(
      proratedAmount(
        { unit: "kilometres", amount: 0.5 },
        week,
        day("2026-12-06"),
      ),
    ).toBe(0.1);
    expect(
      proratedAmount({ unit: "books", amount: 3 }, week, day("2026-12-06")),
    ).toBe(1);
    expect(
      proratedAmount({ unit: "books", amount: 3 }, week, day("2026-11-30")),
    ).toBe(3);
  });

  it("counts months of every length", () => {
    const books = samplePlan({
      category: "reading",
      rhythm: {
        kind: "frequency",
        period: "month",
        everyWeeks: 1,
        unit: "books",
        amount: 2,
      },
      activeFrom: day("2027-01-01"),
    });
    expect(
      toldAll(
        timelineOf({
          plan: books,
          today: "2027-03-02",
          until: "2027-03-31",
          evidence: {
            books: amountsOn({
              "2027-01-05": 1,
              "2027-01-20": 1,
              "2027-02-28": 1,
            }),
          },
        }),
      ),
    ).toEqual([
      "2027-01-31 done on 2027-01-20",
      "2027-02-28 missed",
      "2027-03-31 planned",
    ]);
  });

  it("counts over periods of several weeks", () => {
    const everyTwoWeeks = {
      ...READING,
      rhythm: { ...HUNDRED_PAGES_A_WEEK, everyWeeks: 2 },
    };
    const timeline = timelineOf({
      plan: everyTwoWeeks,
      today: "2026-12-14",
      until: "2026-12-20",
      evidence: {
        pages: amountsOn({ "2026-12-02": 60, "2026-12-09": 40 }),
      },
    });
    expect(timeline.map(keyed)).toEqual([
      ["2026-12-13", "2026-11-30 to 2026-12-13", "2026-12-13"],
      ["2026-12-27", "2026-12-14 to 2026-12-27", "2026-12-27"],
    ]);
    expect(toldAll(timeline)).toEqual([
      "2026-12-13 done on 2026-12-09",
      "2026-12-27 planned",
    ]);
  });

  it("adds the distances of the runs before comparing them with the amount", () => {
    const distance = samplePlan({
      category: "running",
      rhythm: {
        kind: "frequency",
        period: "week",
        everyWeeks: 1,
        unit: "kilometres",
        amount: 20,
      },
      activeFrom: day("2026-11-30"),
    });
    const timeline = timelineOf({
      plan: distance,
      today: "2026-12-06",
      evidence: {
        runs: amountsOn({ "2026-12-01": 10.04, "2026-12-05": 9.93 }),
      },
    });
    expect(toldAll(timeline)).toEqual(["2026-12-06 done on 2026-12-05"]);
    expect(timeline[0]?.amount).toBe(20);
  });
});

describe("changes of a plan", () => {
  it("keep what was stored and apply the new rhythm from the day it counts from", () => {
    const movedToThursday = samplePlan({
      category: "gym",
      rhythm: { ...TUESDAY_EVENING, weekdays: [4] },
      activeFrom: day("2026-12-10"),
    });
    expect(
      toldAll(
        timelineOf({
          plan: movedToThursday,
          today: "2026-12-10",
          until: "2026-12-17",
          stored: [
            { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
            { dueOn: "2026-12-08", state: "missed", resolvedBy: "manual" },
          ],
        }),
      ),
    ).toEqual([
      "2026-12-01 done on 2026-12-01",
      "2026-12-08 missed",
      "2026-12-10 planned",
      "2026-12-17 planned",
    ]);
  });

  it("stop producing occurrences from the day a plan is paused", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...GYM_ON_TUESDAY, pausedOn: day("2026-12-08") },
          today: "2026-12-20",
          until: "2026-12-31",
        }),
      ),
    ).toEqual(["2026-12-01 missed"]);
  });

  it("drop the result of the period that was still running when a plan was paused", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...READING, pausedOn: day("2026-12-09") },
          today: "2026-12-20",
          until: "2026-12-31",
        }),
      ),
    ).toEqual(["2026-12-06 missed"]);
  });

  it("stop at the day a plan was archived and keep its history", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...GYM_ON_TUESDAY, archivedOn: day("2026-12-09") },
          today: "2026-12-20",
          until: "2026-12-31",
          stored: [
            { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
          ],
        }),
      ),
    ).toEqual(["2026-12-01 done on 2026-12-01", "2026-12-08 missed"]);
  });

  it("derive nothing before the day the plans history was last reset", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_ON_TUESDAY,
          today: "2026-12-16",
          historyFrom: "2026-12-10",
        }),
      ),
    ).toEqual(["2026-12-15 missed"]);
  });
});

describe("occurrences that follow the data", () => {
  it("turn an automatic miss into a done when the run arrives late", () => {
    const stored = [
      {
        dueOn: "2026-12-05",
        state: "missed",
        resolvedBy: "automatic",
      },
    ] as const;
    expect(
      toldAll(
        timelineOf({
          plan: RUN_ON_SATURDAY,
          today: "2026-12-08",
          stored,
          evidence: { runs: amountsOn({ "2026-12-05": 9 }) },
        }),
      ),
    ).toEqual(["2026-12-05 done on 2026-12-05"]);
  });

  it("turn an automatic done back when its data is gone", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_ON_TUESDAY,
          today: "2026-12-03",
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
    ).toEqual(["2026-12-01 missed"]);
  });

  it("leave a manual state alone, whatever the data says", () => {
    expect(
      toldAll(
        timelineOf({
          plan: RUN_ON_SATURDAY,
          today: "2026-12-08",
          stored: [{ dueOn: "2026-12-05", state: "declined" }],
          evidence: { runs: amountsOn({ "2026-12-05": 9 }) },
        }),
      ),
    ).toEqual(["2026-12-05 declined"]);
  });

  it("leave an automatic state alone once its window ended more than 30 days ago", () => {
    expect(
      toldAll(
        timelineOf({
          plan: { ...RUN_ON_SATURDAY, pausedOn: day("2026-12-06") },
          today: "2027-01-05",
          stored: [
            { dueOn: "2026-12-05", state: "missed", resolvedBy: "automatic" },
          ],
          evidence: { runs: amountsOn({ "2026-12-05": 9 }) },
        }),
      ),
    ).toEqual(["2026-12-05 missed"]);
  });

  it("validate a postponed occurrence up to its new day and miss it after", () => {
    const postponed = [
      {
        dueOn: "2026-12-01",
        state: "postponed",
        plannedOn: "2026-12-03",
        windowStart: "2026-12-01",
      },
    ] as const;
    const on = (today: string, sessions: readonly string[]) =>
      toldAll(
        timelineOf({
          plan: { ...GYM_ON_TUESDAY, pausedOn: day("2026-12-07") },
          today,
          stored: postponed,
          evidence: { sessionDays: onDays(...sessions) },
        }),
      );
    expect(on("2026-12-02", [])).toEqual(["2026-12-01 postponed"]);
    expect(on("2026-12-03", ["2026-12-03"])).toEqual([
      "2026-12-01 done on 2026-12-03",
    ]);
    expect(on("2026-12-04", [])).toEqual(["2026-12-01 missed"]);
  });

  it("recount the result of a period from the pages that arrive late", () => {
    expect(
      toldAll(
        timelineOf({
          plan: READING,
          today: "2026-12-08",
          until: "2026-12-06",
          stored: [
            {
              dueOn: "2026-12-06",
              state: "missed",
              windowStart: "2026-11-30",
              resolvedBy: "automatic",
              amount: 30,
            },
          ],
          evidence: {
            pages: amountsOn({ "2026-12-01": 30, "2026-12-05": 80 }),
          },
        }),
      ),
    ).toEqual(["2026-12-06 done on 2026-12-05"]);
  });
});
