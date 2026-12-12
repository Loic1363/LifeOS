import { describe, expect, it } from "vitest";
import { historyWith, pointsOf } from "../../../test/achievement-history.js";
import { lifeHistoryWith } from "../../../test/life-history.js";
import {
  HUNDRED_PAGES_A_WEEK,
  type StoredSample,
  THREE_TIMES_A_WEEK,
  TUESDAY_EVENING,
  day,
  samplePlan,
  storedOccurrence,
  timeOfPeriod,
} from "../../../test/plan-samples.js";
import { lifeHistoryCountedFrom } from "../fresh-start/counted-history.js";
import type { Plan } from "../plans/plan.js";
import type { PlanTimeline } from "../plans/plan-day.js";
import {
  PLAN_GOAL_COINS,
  PLAN_OCCURRENCE_COINS,
  planCoinEntries,
} from "./coins/plan-coins.js";
import {
  NO_REWARD_RECORDS,
  type RewardRecords,
  rewardAdditions,
} from "./reward-records.js";

const TIDY: Plan = samplePlan({ id: 1, name: "Tidy the room" });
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
});
const MONTHLY_BOOKS: Plan = samplePlan({
  id: 4,
  category: "reading",
  name: "Two books",
  rhythm: {
    kind: "frequency",
    period: "month",
    everyWeeks: 1,
    unit: "books",
    amount: 2,
  },
});
const VACUUM: Plan = samplePlan({
  id: 5,
  name: "Vacuum",
  rhythm: THREE_TIMES_A_WEEK,
  activeFrom: day("2026-11-30"),
});

function timelineWith(plan: Plan, rows: readonly StoredSample[]): PlanTimeline {
  return { plan, timeline: rows.map((row) => storedOccurrence(plan, row)) };
}

const KEPT: readonly PlanTimeline[] = [
  timelineWith(TIDY, [
    { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-02" },
    { dueOn: "2026-12-12", state: "missed" },
    { dueOn: "2026-12-22", state: "done", doneOn: "2026-12-20" },
  ]),
  timelineWith(GYM, [
    { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-01" },
    { dueOn: "2026-12-08", state: "declined" },
    { dueOn: "2026-12-15", state: "done", doneOn: "2026-12-15" },
    { dueOn: "2026-12-22", state: "done", doneOn: "2026-12-22" },
    { dueOn: "2026-12-29", state: "postponed", plannedOn: "2026-12-30" },
  ]),
  timelineWith(READING, [
    { dueOn: "2026-12-06", state: "done", doneOn: "2026-12-04", amount: 120 },
    { dueOn: "2026-12-13", state: "missed", amount: 40 },
  ]),
  timelineWith(MONTHLY_BOOKS, [
    { dueOn: "2026-12-31", state: "done", doneOn: "2026-12-28", amount: 2 },
  ]),
];

describe("the coins of the plans", () => {
  it("give 5 coins for an occurrence done, 15 for a weekly goal and 40 for a monthly goal", () => {
    expect(PLAN_OCCURRENCE_COINS).toBe(5);
    expect(PLAN_GOAL_COINS).toEqual({ week: 15, month: 40 });
    expect(
      planCoinEntries(KEPT, null, false).map((entry) => [
        entry.sourceKind,
        entry.sourceId,
        entry.date,
        entry.amount,
        entry.label,
      ]),
    ).toEqual([
      [
        "plan-occurrence",
        "1:2026-12-01",
        day("2026-12-02"),
        5,
        "Tidy the room",
      ],
      [
        "plan-occurrence",
        "1:2026-12-22",
        day("2026-12-20"),
        5,
        "Tidy the room",
      ],
      ["plan-occurrence", "2:2026-12-01", day("2026-12-01"), 5, "Home routine"],
      ["plan-occurrence", "2:2026-12-15", day("2026-12-15"), 5, "Home routine"],
      ["plan-occurrence", "2:2026-12-22", day("2026-12-22"), 5, "Home routine"],
      ["plan-period", "3:2026-12-06", day("2026-12-04"), 15, "Read"],
      ["plan-period", "4:2026-12-31", day("2026-12-28"), 40, "Two books"],
    ]);
  });

  it("give nothing for a miss, a decline or an occurrence still open", () => {
    expect(
      planCoinEntries(
        [
          timelineWith(GYM, [
            { dueOn: "2026-12-08", state: "declined" },
            { dueOn: "2026-12-15", state: "missed" },
            {
              dueOn: "2026-12-29",
              state: "postponed",
              plannedOn: "2026-12-30",
            },
          ]),
        ],
        null,
        false,
      ),
    ).toEqual([]);
  });

  it("give nothing for what was done before the day the milestones count from", () => {
    expect(
      planCoinEntries(KEPT, day("2026-12-15"), false).map(
        (entry) => entry.sourceId,
      ),
    ).toEqual(["1:2026-12-22", "2:2026-12-15", "2:2026-12-22", "4:2026-12-31"]);
  });

  it("are coins of the history only when the caller says so", () => {
    expect(
      planCoinEntries(KEPT, null, false).every((entry) => !entry.fromHistory),
    ).toBe(true);
    expect(
      planCoinEntries(KEPT, null, true).every((entry) => entry.fromHistory),
    ).toBe(true);
  });
});

describe("plan coins in a run", () => {
  const catalogue = { bonus: { day: 0, week: 0 }, missions: [] };
  const run = (records: RewardRecords, plans: readonly PlanTimeline[]) =>
    rewardAdditions(
      records,
      [],
      lifeHistoryWith({ plans }),
      [],
      catalogue,
      day("2026-12-31"),
    );

  it("are granted once: the next run adds nothing for the same occurrences", () => {
    const first = run(NO_REWARD_RECORDS, KEPT);
    expect(first.coinEntries).toHaveLength(7);
    expect(first.coinEntries.every((entry) => entry.fromHistory)).toBe(true);

    const second = run(
      {
        ...NO_REWARD_RECORDS,
        coinEntries: first.coinEntries.map((entry, index) => ({
          ...entry,
          id: index + 1,
          shown: false,
        })),
      },
      KEPT,
    );
    expect(second.coinEntries).toEqual([]);
  });

  it("stay granted when the occurrence is corrected afterwards, and are not granted again when it is done again", () => {
    const granted = run(NO_REWARD_RECORDS, [
      timelineWith(TIDY, [
        { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-02" },
      ]),
    ]).coinEntries.map((entry, index) => ({
      ...entry,
      id: index + 1,
      shown: true,
    }));
    const records = { ...NO_REWARD_RECORDS, coinEntries: granted };

    expect(
      run(records, [
        timelineWith(TIDY, [{ dueOn: "2026-12-01", state: "missed" }]),
      ]).coinEntries,
    ).toEqual([]);
    expect(
      run(records, [
        timelineWith(TIDY, [
          { dueOn: "2026-12-01", state: "done", doneOn: "2026-12-03" },
        ]),
      ]).coinEntries,
    ).toEqual([]);
  });

  it("are gains of their own once the history was granted, as on every installation that updates", () => {
    const additions = run({ ...NO_REWARD_RECORDS, historyGranted: true }, KEPT);

    expect(additions.coinEntries).toHaveLength(7);
    expect(additions.coinEntries.every((entry) => !entry.fromHistory)).toBe(
      true,
    );
  });

  it("count from the start date of a fresh start", () => {
    const counted = lifeHistoryCountedFrom(
      lifeHistoryWith({ plans: KEPT }),
      day("2026-12-15"),
    );
    const additions = rewardAdditions(
      NO_REWARD_RECORDS,
      [],
      counted,
      [],
      catalogue,
      day("2026-12-31"),
    );

    expect(additions.coinEntries.map((entry) => entry.sourceId)).toEqual([
      "1:2026-12-22",
      "2:2026-12-15",
      "2:2026-12-22",
      "4:2026-12-31",
    ]);
  });
});

describe("the plan achievements", () => {
  const history = historyWith({ plans: KEPT });

  it("count the scheduled occurrences done, of every plan or of one category", () => {
    expect(pointsOf("plan-occurrences-done", history)).toEqual([
      ["2026-12-01", 1],
      ["2026-12-02", 2],
      ["2026-12-15", 3],
      ["2026-12-20", 4],
      ["2026-12-22", 5],
    ]);
    expect(
      pointsOf("plan-occurrences-done", history, { planCategory: "home" }),
    ).toEqual([
      ["2026-12-02", 1],
      ["2026-12-20", 2],
    ]);
  });

  it("keep the longest run of one plan: a miss breaks it, a decline freezes it", () => {
    expect(pointsOf("plan-occurrences-in-a-row", history)).toEqual([
      ["2026-12-01", 1],
      ["2026-12-15", 2],
      ["2026-12-22", 3],
    ]);
    expect(
      pointsOf("plan-occurrences-in-a-row", history, { planCategory: "home" }),
    ).toEqual([["2026-12-02", 1]]);
  });

  it("count the period goals reached, of every period or of one", () => {
    expect(pointsOf("plan-goals-reached", history)).toEqual([
      ["2026-12-04", 1],
      ["2026-12-28", 2],
    ]);
    expect(
      pointsOf("plan-goals-reached", history, { period: "month" }),
    ).toEqual([["2026-12-28", 1]]);
    expect(
      pointsOf("plan-goals-reached", history, { planCategory: "series" }),
    ).toEqual([]);
  });

  it("leave out what was settled before the start date of a fresh start", () => {
    const counted = lifeHistoryCountedFrom(
      lifeHistoryWith({ plans: KEPT }),
      day("2026-12-15"),
    );

    expect(
      pointsOf("plan-occurrences-done", historyWith({ plans: counted.plans })),
    ).toEqual([
      ["2026-12-15", 1],
      ["2026-12-20", 2],
      ["2026-12-22", 3],
    ]);
  });
});

describe("a time of a frequency", () => {
  it("earns 5 coins when it is done and counts as an occurrence done, never as a goal reached", () => {
    const times = timelineWith(VACUUM, [
      timeOfPeriod("2026-11-30", "2026-12-06", {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-12-03",
      }),
      timeOfPeriod("2026-11-30", "2026-12-06", {
        dueOn: "2026-12-01",
        state: "declined",
        declinedOn: "2026-12-04",
      }),
      timeOfPeriod("2026-11-30", "2026-12-06", {
        dueOn: "2026-12-02",
        state: "missed",
        resolvedBy: "automatic",
      }),
    ]);
    const history = historyWith({ plans: [times] });

    expect(
      planCoinEntries([times], null, false).map((entry) => [
        entry.sourceKind,
        entry.sourceId,
        entry.date,
        entry.amount,
        entry.label,
      ]),
    ).toEqual([
      ["plan-occurrence", "5:2026-11-30", day("2026-12-03"), 5, "Vacuum"],
    ]);
    expect(pointsOf("plan-occurrences-done", history)).toEqual([
      ["2026-12-03", 1],
    ]);
    expect(pointsOf("plan-occurrences-in-a-row", history)).toEqual([
      ["2026-12-03", 1],
    ]);
    expect(pointsOf("plan-goals-reached", history)).toEqual([]);
  });
});
