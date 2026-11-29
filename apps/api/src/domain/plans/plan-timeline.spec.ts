import { describe, expect, it } from "vitest";
import {
  FIRST_OF_THE_MONTH,
  HUNDRED_PAGES_A_WEEK,
  TUESDAY_EVENING,
  amountsOn,
  day,
  onDays,
  samplePlan,
  timelineOf,
  toldAll,
} from "../../../test/plan-samples.js";
import { formatCalendarDate } from "../calendar/calendar-date.js";
import type { Plan } from "./plan.js";
import { proratedAmount } from "./plan-timeline.js";

const GYM_ON_TUESDAY: Plan = samplePlan({
  category: "gym",
  name: "Home routine",
  rhythm: TUESDAY_EVENING,
});

const RUN_ON_SATURDAY: Plan = samplePlan({
  category: "running",
  name: "Long run",
  rhythm: {
    kind: "weekdays",
    weekdays: [6],
    startMinute: null,
    endMinute: null,
  },
  targetKm: 8,
});

const READING: Plan = samplePlan({
  category: "reading",
  name: "Read",
  rhythm: HUNDRED_PAGES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

describe("a plan every N days with a tolerance", () => {
  const plan = samplePlan();

  it("is first due on its start day, then every N days while nothing is done", () => {
    expect(
      toldAll(timelineOf({ plan, today: "2026-12-01", until: "2027-01-05" })),
    ).toEqual([
      "2026-12-01 planned",
      "2026-12-11 planned",
      "2026-12-21 planned",
      "2026-12-31 planned",
    ]);
  });

  it("counts the next date from the day it was really done", () => {
    const timeline = timelineOf({
      plan,
      today: "2026-12-05",
      until: "2026-12-31",
      stored: [{ dueOn: "2026-12-01", state: "done", doneOn: "2026-12-03" }],
    });
    expect(toldAll(timeline)).toEqual([
      "2026-12-01 done on 2026-12-03",
      "2026-12-13 planned",
      "2026-12-23 planned",
    ]);
    const next = timeline[1];
    expect(next && formatCalendarDate(next.windowStart)).toBe("2026-12-04");
    expect(next && formatCalendarDate(next.windowEnd)).toBe("2026-12-16");
  });

  it("misses an occurrence at the end of its window and keeps the rhythm", () => {
    expect(
      toldAll(timelineOf({ plan, today: "2026-12-04", until: "2026-12-12" })),
    ).toEqual(["2026-12-01 planned", "2026-12-11 planned"]);
    expect(
      toldAll(timelineOf({ plan, today: "2026-12-05", until: "2026-12-12" })),
    ).toEqual(["2026-12-01 missed", "2026-12-11 planned"]);
    expect(
      toldAll(timelineOf({ plan, today: "2026-12-30", until: "2026-12-31" })),
    ).toEqual([
      "2026-12-01 missed",
      "2026-12-11 missed",
      "2026-12-21 missed",
      "2026-12-31 planned",
    ]);
  });

  it("lets a late done fulfil the next occurrence and count from that day", () => {
    expect(
      toldAll(
        timelineOf({
          plan,
          today: "2026-12-06",
          until: "2026-12-31",
          stored: [
            {
              dueOn: "2026-12-01",
              state: "missed",
              windowEnd: "2026-12-04",
              resolvedBy: "automatic",
            },
            { dueOn: "2026-12-11", state: "done", doneOn: "2026-12-06" },
          ],
        }),
      ),
    ).toEqual([
      "2026-12-01 missed",
      "2026-12-11 done on 2026-12-06",
      "2026-12-16 planned",
      "2026-12-26 planned",
    ]);
  });

  it("continues from the due date after a decline", () => {
    expect(
      toldAll(
        timelineOf({
          plan,
          today: "2026-12-02",
          until: "2026-12-22",
          stored: [
            { dueOn: "2026-12-01", state: "declined", windowEnd: "2026-12-04" },
          ],
        }),
      ),
    ).toEqual([
      "2026-12-01 declined",
      "2026-12-11 planned",
      "2026-12-21 planned",
    ]);
  });

  it("counts weeks as seven days", () => {
    const everyTwoWeeks = samplePlan({
      rhythm: { kind: "interval", every: 2, unit: "weeks", toleranceDays: 2 },
    });
    expect(
      toldAll(
        timelineOf({
          plan: everyTwoWeeks,
          today: "2026-12-01",
          until: "2026-12-31",
        }),
      ),
    ).toEqual([
      "2026-12-01 planned",
      "2026-12-15 planned",
      "2026-12-29 planned",
    ]);
  });

  it("is validated by a gym session, each session counting once", () => {
    const everyThreeDays = samplePlan({
      category: "gym",
      rhythm: { kind: "interval", every: 3, unit: "days", toleranceDays: 1 },
    });
    expect(
      toldAll(
        timelineOf({
          plan: everyThreeDays,
          today: "2026-12-06",
          until: "2026-12-10",
          evidence: { sessionDays: onDays("2026-12-01", "2026-12-05") },
        }),
      ),
    ).toEqual([
      "2026-12-01 done on 2026-12-01",
      "2026-12-04 done on 2026-12-05",
      "2026-12-08 planned",
    ]);
  });

  it("shows a postponed occurrence at its new day and plans the next ones after it", () => {
    const timeline = timelineOf({
      plan,
      today: "2026-12-02",
      until: "2026-12-25",
      stored: [
        {
          dueOn: "2026-12-01",
          state: "postponed",
          plannedOn: "2026-12-05",
          windowStart: "2026-12-01",
        },
      ],
    });
    expect(toldAll(timeline)).toEqual([
      "2026-12-01 postponed",
      "2026-12-15 planned",
      "2026-12-25 planned",
    ]);
    expect(timeline[0] && formatCalendarDate(timeline[0].plannedOn)).toBe(
      "2026-12-05",
    );
  });
});

describe("a plan on chosen weekdays", () => {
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
    expect(timeline[0]?.snapshot).toMatchObject({
      title: "Home routine",
      startMinute: 1140,
      endMinute: 1200,
    });
  });

  it("is validated by a gym session that day and missed the day after otherwise", () => {
    expect(
      toldAll(
        timelineOf({
          plan: GYM_ON_TUESDAY,
          today: "2026-12-10",
          until: "2026-12-15",
          evidence: { sessionDays: onDays("2026-12-01", "2026-12-09") },
        }),
      ),
    ).toEqual([
      "2026-12-01 done on 2026-12-01",
      "2026-12-08 missed",
      "2026-12-15 planned",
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

  it("never validates a home task by itself", () => {
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({ rhythm: TUESDAY_EVENING }),
          today: "2026-12-03",
          evidence: { sessionDays: onDays("2026-12-01") },
        }),
      ),
    ).toEqual(["2026-12-01 missed"]);
  });
});

describe("a monthly plan", () => {
  it("falls on the last day of a month that lacks its day", () => {
    const endOfMonth = samplePlan({
      rhythm: { kind: "monthly", dayOfMonth: 31, toleranceDays: 0 },
      activeFrom: day("2027-01-15"),
    });
    expect(
      toldAll(
        timelineOf({
          plan: endOfMonth,
          today: "2027-01-15",
          until: "2027-04-30",
        }),
      ),
    ).toEqual([
      "2027-01-31 planned",
      "2027-02-28 planned",
      "2027-03-31 planned",
      "2027-04-30 planned",
    ]);
    expect(
      toldAll(
        timelineOf({
          plan: { ...endOfMonth, activeFrom: day("2028-02-01") },
          today: "2028-02-01",
          until: "2028-02-29",
        }),
      ),
    ).toEqual(["2028-02-29 planned"]);
  });

  it("has a window around its day, cut at the start of the plan", () => {
    const sheets = samplePlan({
      rhythm: FIRST_OF_THE_MONTH,
      activeFrom: day("2026-11-29"),
    });
    const timeline = timelineOf({
      plan: sheets,
      today: "2026-11-29",
      until: "2027-01-01",
    });
    expect(
      timeline.map((occurrence) => [
        formatCalendarDate(occurrence.windowStart),
        formatCalendarDate(occurrence.dueOn),
        formatCalendarDate(occurrence.windowEnd),
      ]),
    ).toEqual([
      ["2026-11-29", "2026-12-01", "2026-12-04"],
      ["2026-12-29", "2027-01-01", "2027-01-04"],
    ]);
  });

  it("is missed once its window has passed and stays on its day of the month", () => {
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({
            rhythm: FIRST_OF_THE_MONTH,
            activeFrom: day("2026-11-29"),
          }),
          today: "2026-12-05",
          until: "2027-01-01",
        }),
      ),
    ).toEqual(["2026-12-01 missed", "2027-01-01 planned"]);
  });
});

describe("a period goal", () => {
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
        { kind: "goal", period: "week", unit: "kilometres", amount: 20 },
        week,
        day("2026-12-04"),
      ),
    ).toBe(8.6);
    expect(
      proratedAmount(
        { kind: "goal", period: "week", unit: "runs", amount: 3 },
        week,
        day("2026-12-06"),
      ),
    ).toBe(1);
    expect(
      proratedAmount(
        { kind: "goal", period: "week", unit: "runs", amount: 3 },
        week,
        day("2026-11-30"),
      ),
    ).toBe(3);
  });

  it("counts months of every length", () => {
    const books = samplePlan({
      category: "reading",
      rhythm: { kind: "goal", period: "month", unit: "books", amount: 2 },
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

  it("adds the distances of the runs before comparing them with the goal", () => {
    const distance = samplePlan({
      category: "running",
      rhythm: { kind: "goal", period: "week", unit: "kilometres", amount: 20 },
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

  it("drop the occurrence that was still open when a plan was paused", () => {
    expect(
      toldAll(
        timelineOf({
          plan: samplePlan({ pausedOn: day("2026-12-03") }),
          today: "2026-12-20",
          until: "2026-12-31",
        }),
      ),
    ).toEqual([]);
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
});
