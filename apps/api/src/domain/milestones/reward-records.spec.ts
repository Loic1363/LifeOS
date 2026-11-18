import { describe, expect, it } from "vitest";
import { daysAgo, historyWorkout } from "../../../test/achievement-history.js";
import { testDailySummary } from "../../../test/garmin-records.js";
import {
  ELEVATED_PUSH_UP,
  PUSH_UP,
  repsSet,
} from "../../../test/gym-records.js";
import {
  drawnMission,
  fullDay,
  lifeHistoryWith,
  missionDefinition,
} from "../../../test/life-history.js";
import { weighedDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import type { AchievementDefinition } from "./achievements/achievement.js";
import type { UnlockedTier } from "./achievements/standing.js";
import type { CoinEntry, StoredCoinEntry } from "./coins/coin-ledger.js";
import type { LifeHistory } from "./life-history.js";
import type { DrawnMission, MissionCatalogue } from "./missions/mission.js";
import {
  missionSourceId,
  missionSourceOf,
  progressOf,
  reachesAmount,
} from "./missions/mission-progress.js";
import {
  NO_REWARD_RECORDS,
  type RewardAdditions,
  type RewardRecords,
  coinBalance,
  currentMissions,
  rewardAdditions,
} from "./reward-records.js";

const TODAY = daysAgo(0);
const YESTERDAY = daysAgo(1);
const TWO_DAYS_AGO = daysAgo(2);
const MONDAY = daysAgo(1);
const NEXT_MONDAY = daysAgo(-6);
const NEXT_TUESDAY = daysAgo(-7);

const BOTH_PUSH_UPS = { exercises: ["pushUp", "elevatedPushUp"] };

const CATALOGUE: MissionCatalogue = {
  bonus: { day: 25, week: 100 },
  missions: [
    missionDefinition("push-ups-30", { parameters: BOTH_PUSH_UPS }),
    missionDefinition("weight-logged", {
      category: "weight",
      name: "Weight logged",
      family: "days-logged",
      parameters: { with: "weight" },
      amount: { kind: "fixed", value: 1 },
    }),
    missionDefinition("full-day-logged", {
      category: "logging",
      name: "A full day logged",
      family: "days-logged",
      parameters: { with: "full" },
      amount: { kind: "fixed", value: 1 },
    }),
    missionDefinition("push-ups-150", {
      period: "week",
      parameters: BOTH_PUSH_UPS,
      amount: { kind: "fixed", value: 150 },
      coins: 40,
    }),
    missionDefinition("weight-logged-5-days", {
      period: "week",
      category: "weight",
      name: "Weight logged on {n} days",
      family: "days-logged",
      parameters: { with: "weight" },
      amount: { kind: "fixed", value: 5 },
      coins: 40,
    }),
  ],
};

const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: "push-ups-total",
    family: "repetitions",
    category: "gym",
    name: "Push-ups",
    description: "Push-ups done in total.",
    tiers: [
      { tier: "bronze", threshold: 100 },
      { tier: "silver", threshold: 500 },
    ],
    parameters: BOTH_PUSH_UPS,
  },
];

const BRONZE: UnlockedTier = {
  achievementId: "push-ups-total",
  tier: "bronze",
  unlockedOn: daysAgo(60),
  xp: 50,
};

const SILVER: UnlockedTier = { ...BRONZE, tier: "silver", unlockedOn: TODAY };

const IN_USE = lifeHistoryWith({
  days: [weighedDay(daysAgo(5), 96)],
  workouts: [historyWorkout(1, daysAgo(5), [repsSet(PUSH_UP, 10)])],
});

function historyOf(parts: Partial<LifeHistory> = {}): LifeHistory {
  return {
    ...IN_USE,
    ...parts,
    days: [...IN_USE.days, ...(parts.days ?? [])],
    workouts: [...IN_USE.workouts, ...(parts.workouts ?? [])],
  };
}

function recordsOf(parts: Partial<RewardRecords> = {}): RewardRecords {
  return {
    ...NO_REWARD_RECORDS,
    missionsStart: TODAY,
    historyGranted: true,
    ...parts,
  };
}

function stored(entries: readonly CoinEntry[]): readonly StoredCoinEntry[] {
  return entries.map((entry, index) => ({
    ...entry,
    id: index + 1,
    shown: false,
  }));
}

function after(
  records: RewardRecords,
  additions: RewardAdditions,
): RewardRecords {
  return {
    ...records,
    historyGranted: true,
    missions: [...records.missions, ...additions.missions],
    coinEntries: [
      ...records.coinEntries,
      ...stored(additions.coinEntries).map((entry) => ({
        ...entry,
        id: records.coinEntries.length + entry.id,
      })),
    ],
  };
}

function additionsOn(
  today: CalendarDate,
  records: RewardRecords,
  history: LifeHistory = IN_USE,
  tiers: readonly UnlockedTier[] = [],
): RewardAdditions {
  return rewardAdditions(
    records,
    tiers,
    history,
    ACHIEVEMENTS,
    CATALOGUE,
    today,
  );
}

function sourcesOf(entries: readonly CoinEntry[]): readonly string[] {
  return entries.map(
    (entry) =>
      `${entry.sourceKind} ${entry.sourceId} ${String(entry.amount)} ${formatCalendarDate(entry.date)}`,
  );
}

function weekSourcesOf(entries: readonly CoinEntry[]): readonly string[] {
  return sourcesOf(entries).filter((source) => source.includes("-W"));
}

function drawsOf(missions: readonly DrawnMission[]): readonly string[] {
  return missions
    .map(
      (mission) =>
        `${mission.period} ${formatCalendarDate(mission.periodStart)} ${mission.missionId}`,
    )
    .sort();
}

function pushUps(id: number, day: CalendarDate, reps: number) {
  return historyWorkout(id, day, [
    repsSet(PUSH_UP, reps - 5),
    repsSet(ELEVATED_PUSH_UP, 5),
  ]);
}

describe("tier coins in a run", () => {
  it("backfills every stored tier from the history at the first run", () => {
    const additions = additionsOn(
      TODAY,
      recordsOf({ historyGranted: false }),
      IN_USE,
      [BRONZE, SILVER],
    );
    const tiers = additions.coinEntries.filter(
      (entry) => entry.sourceKind === "achievement-tier",
    );

    expect(tiers).toEqual([
      {
        date: daysAgo(60),
        amount: 10,
        sourceKind: "achievement-tier",
        sourceId: "push-ups-total:bronze",
        label: "Push-ups, 100 repetitions",
        fromHistory: true,
      },
      {
        date: TODAY,
        amount: 25,
        sourceKind: "achievement-tier",
        sourceId: "push-ups-total:silver",
        label: "Push-ups, 500 repetitions",
        fromHistory: true,
      },
    ]);
  });

  it("gives nothing twice: the next run adds no tier coin", () => {
    const first = recordsOf({ historyGranted: false });
    const second = after(first, additionsOn(TODAY, first, IN_USE, [BRONZE]));

    expect(
      additionsOn(TODAY, second, IN_USE, [BRONZE]).coinEntries.filter(
        (entry) => entry.sourceKind === "achievement-tier",
      ),
    ).toEqual([]);
    expect(coinBalance(second)).toBe(10);
  });

  it("gives a tier unlocked later as a gain of its own, not as history", () => {
    const first = recordsOf({ historyGranted: false });
    const second = after(first, additionsOn(TODAY, first, IN_USE, [BRONZE]));
    const [silver] = additionsOn(TODAY, second, IN_USE, [
      BRONZE,
      SILVER,
    ]).coinEntries;

    expect(silver).toMatchObject({
      sourceId: "push-ups-total:silver",
      amount: 25,
      fromHistory: false,
    });
  });

  it("still gives tier coins without a missions start day, and draws nothing", () => {
    const additions = additionsOn(
      TODAY,
      { ...NO_REWARD_RECORDS, historyGranted: true },
      IN_USE,
      [BRONZE],
    );

    expect(sourcesOf(additions.coinEntries)).toEqual([
      `achievement-tier push-ups-total:bronze 10 ${formatCalendarDate(daysAgo(60))}`,
    ]);
    expect(additions.missions).toEqual([]);
  });
});

describe("the draws of a run", () => {
  it("draws the day and the week on the start day, and nothing before it", () => {
    const { missions } = additionsOn(TODAY, recordsOf());

    expect(drawsOf(missions)).toEqual([
      "day 2026-11-17 full-day-logged",
      "day 2026-11-17 push-ups-30",
      "day 2026-11-17 weight-logged",
      "week 2026-11-16 push-ups-150",
      "week 2026-11-16 weight-logged-5-days",
    ]);
  });

  it("keeps a stored draw: a second run draws nothing", () => {
    const first = recordsOf();
    const second = after(first, additionsOn(TODAY, first));

    expect(additionsOn(TODAY, second).missions).toEqual([]);
  });

  it("keeps a stored draw when the catalogue changed since", () => {
    const records = recordsOf({
      missions: [
        drawnMission(TODAY, { missionId: "old-mission", amount: 20 }),
        drawnMission(MONDAY, { period: "week", missionId: "old-week" }),
      ],
    });

    expect(additionsOn(TODAY, records).missions).toEqual([]);
  });

  it("does not draw twice the same mission in a row", () => {
    const records = recordsOf({ missionsStart: YESTERDAY });
    const yesterday = after(records, additionsOn(YESTERDAY, records));
    const today = additionsOn(TODAY, yesterday).missions.filter(
      (mission) => mission.period === "day",
    );

    expect(
      drawsOf(yesterday.missions.filter((mission) => mission.period === "day")),
    ).toHaveLength(3);
    expect(today).toEqual([]);
  });

  it("draws a day of grace that has no draw yet, before today", () => {
    const { missions } = additionsOn(
      TODAY,
      recordsOf({ missionsStart: TWO_DAYS_AGO }),
    );

    expect(
      drawsOf(missions.filter((mission) => mission.period === "day")),
    ).toEqual([
      "day 2026-11-16 full-day-logged",
      "day 2026-11-16 push-ups-30",
      "day 2026-11-16 weight-logged",
    ]);
  });
});

describe("missions completing from the data", () => {
  const drawn = recordsOf({
    missions: [
      drawnMission(TODAY),
      drawnMission(TODAY, {
        position: 2,
        missionId: "weight-logged",
        category: "weight",
        family: "days-logged",
        parameters: { with: "weight" },
        name: "Weight logged",
        amount: 1,
      }),
      drawnMission(MONDAY, {
        period: "week",
        missionId: "push-ups-150",
        name: "150 push-ups",
        amount: 150,
        coins: 40,
      }),
    ],
  });

  it("completes nothing while the amounts are not reached", () => {
    const history = historyOf({ workouts: [pushUps(2, TODAY, 29)] });

    expect(additionsOn(TODAY, drawn, history).coinEntries).toEqual([]);
  });

  it("completes a mission when its amount is reached, dated on the log day", () => {
    const history = historyOf({ workouts: [pushUps(2, TODAY, 30)] });

    expect(additionsOn(TODAY, drawn, history).coinEntries).toEqual([
      {
        date: TODAY,
        amount: 10,
        sourceKind: "mission",
        sourceId: "2026-11-17:push-ups-30",
        label: "30 push-ups",
        fromHistory: false,
      },
    ]);
  });

  it("is never history, even at the first run", () => {
    const history = historyOf({ workouts: [pushUps(2, TODAY, 30)] });
    const [entry] = additionsOn(
      TODAY,
      { ...drawn, historyGranted: false },
      history,
    ).coinEntries;

    expect(entry?.fromHistory).toBe(false);
  });

  it("stays completed when the data is removed, and is paid once", () => {
    const first = after(
      drawn,
      additionsOn(
        TODAY,
        drawn,
        historyOf({ workouts: [pushUps(2, TODAY, 30)] }),
      ),
    );

    expect(additionsOn(TODAY, first, IN_USE).coinEntries).toEqual([]);
    expect(
      additionsOn(
        TODAY,
        first,
        historyOf({ workouts: [pushUps(2, TODAY, 60)] }),
      ).coinEntries,
    ).toEqual([]);
    expect(
      currentMissions(first, IN_USE, CATALOGUE, TODAY).day.missions[0],
    ).toMatchObject({ completed: true, text: "Done", value: 0 });
    expect(coinBalance(first)).toBe(10);
  });

  it("gives the bonus when every mission of the period is done, once", () => {
    const history = historyOf({
      workouts: [pushUps(2, TODAY, 30)],
      days: [weighedDay(TODAY, 95)],
    });
    const additions = additionsOn(TODAY, drawn, history);
    const next = after(drawn, additions);

    expect(sourcesOf(additions.coinEntries)).toEqual([
      "mission 2026-11-17:push-ups-30 10 2026-11-17",
      "mission 2026-11-17:weight-logged 10 2026-11-17",
      "mission-bonus 2026-11-17 25 2026-11-17",
    ]);
    expect(additions.coinEntries[2]?.label).toBe("All daily missions");
    expect(additionsOn(TODAY, next, history).coinEntries).toEqual([]);
    expect(currentMissions(next, history, CATALOGUE, TODAY).day.bonus).toEqual({
      coins: 25,
      earned: true,
    });
  });

  it("gives the bonus when the last mission is done in a later run", () => {
    const half = after(
      drawn,
      additionsOn(TODAY, drawn, historyOf({ days: [weighedDay(TODAY, 95)] })),
    );
    const done = additionsOn(
      TODAY,
      half,
      historyOf({ workouts: [pushUps(2, TODAY, 30)] }),
    );

    expect(sourcesOf(done.coinEntries)).toEqual([
      "mission 2026-11-17:push-ups-30 10 2026-11-17",
      "mission-bonus 2026-11-17 25 2026-11-17",
    ]);
  });

  it("adds the week over its days and gives the weekly bonus", () => {
    const untilToday = [pushUps(2, MONDAY, 70), pushUps(3, TODAY, 50)];
    const untilThursday = [...untilToday, pushUps(4, daysAgo(-2), 30)];
    const started = { ...drawn, missionsStart: daysAgo(10) };

    expect(
      weekSourcesOf(
        additionsOn(TODAY, started, historyOf({ workouts: untilToday }))
          .coinEntries,
      ),
    ).toEqual([]);
    expect(
      weekSourcesOf(
        additionsOn(
          daysAgo(-2),
          started,
          historyOf({ workouts: untilThursday }),
        ).coinEntries,
      ),
    ).toEqual([
      "mission 2026-W47:push-ups-150 40 2026-11-19",
      "mission-bonus 2026-W47 100 2026-11-19",
    ]);
  });
});

describe("expiry and the day of grace", () => {
  const yesterday = recordsOf({
    missionsStart: daysAgo(10),
    missions: [
      drawnMission(YESTERDAY),
      drawnMission(TODAY, { missionId: "weight-logged-today", amount: 500 }),
      drawnMission(MONDAY, {
        period: "week",
        missionId: "push-ups-150",
        name: "150 push-ups",
        amount: 150,
        coins: 40,
      }),
      drawnMission(NEXT_MONDAY, {
        period: "week",
        missionId: "push-ups-9000",
        amount: 9000,
      }),
    ],
  });
  const lateEntry = historyOf({ workouts: [pushUps(2, YESTERDAY, 30)] });

  it("completes yesterday's mission from data entered today, dated today", () => {
    expect(
      sourcesOf(additionsOn(TODAY, yesterday, lateEntry).coinEntries),
    ).toEqual([
      "mission 2026-11-16:push-ups-30 10 2026-11-17",
      "mission-bonus 2026-11-16 25 2026-11-17",
    ]);
  });

  it("counts only the data of the period itself during the grace", () => {
    const today = historyOf({ workouts: [pushUps(2, TODAY, 30)] });

    expect(additionsOn(TODAY, yesterday, today).coinEntries).toEqual([]);
  });

  it("lets a day expire two log days later, without penalty", () => {
    const additions = additionsOn(daysAgo(-1), yesterday, lateEntry);

    expect(additions.coinEntries).toEqual([]);
    expect(coinBalance(after(yesterday, additions))).toBe(0);
  });

  it("keeps a week evaluable on the Monday after it, then lets it expire", () => {
    const history = historyOf({ workouts: [pushUps(2, daysAgo(-5), 150)] });

    expect(
      weekSourcesOf(additionsOn(NEXT_MONDAY, yesterday, history).coinEntries),
    ).toEqual([
      "mission 2026-W47:push-ups-150 40 2026-11-23",
      "mission-bonus 2026-W47 100 2026-11-23",
    ]);
    expect(
      weekSourcesOf(additionsOn(NEXT_TUESDAY, yesterday, history).coinEntries),
    ).toEqual([]);
  });
});

describe("the start day of the missions", () => {
  it("counts nothing from before the start day in the first week", () => {
    const records = recordsOf({
      missions: [
        drawnMission(MONDAY, {
          period: "week",
          missionId: "push-ups-150",
          name: "150 push-ups",
          amount: 150,
          coins: 40,
        }),
      ],
    });
    const before = historyOf({ workouts: [pushUps(2, MONDAY, 150)] });
    const since = historyOf({
      workouts: [pushUps(2, MONDAY, 150), pushUps(3, TODAY, 150)],
    });

    expect(additionsOn(TODAY, records, before).coinEntries).toEqual([]);
    expect(
      currentMissions(records, before, CATALOGUE, TODAY).week.missions[0],
    ).toMatchObject({ value: 0, text: "0 of 150 push-ups" });
    expect(
      weekSourcesOf(additionsOn(TODAY, records, since).coinEntries),
    ).toEqual([
      "mission 2026-W47:push-ups-150 40 2026-11-17",
      "mission-bonus 2026-W47 100 2026-11-17",
    ]);
  });

  it("has no mission for a day before the start day", () => {
    const records = recordsOf({ missionsStart: daysAgo(-1) });

    expect(
      additionsOn(TODAY, records).missions.map((each) => each.period),
    ).toEqual(["week", "week"]);
    expect(
      currentMissions(records, IN_USE, CATALOGUE, TODAY).day.missions,
    ).toEqual([]);
  });
});

describe("currentMissions", () => {
  it("shows the draw computed on the fly, the one the next run stores", () => {
    const records = recordsOf();
    const shown = currentMissions(records, IN_USE, CATALOGUE, TODAY);
    const { missions } = additionsOn(TODAY, records);

    expect(shown.day.missions.map((each) => each.mission)).toEqual(
      missions.filter((mission) => mission.period === "day"),
    );
    expect(shown.week.missions.map((each) => each.mission)).toEqual(
      missions.filter((mission) => mission.period === "week"),
    );
    expect(shown.day.periodStart).toEqual(TODAY);
    expect(shown.week.periodStart).toEqual(MONDAY);
    expect(shown.week.bonus).toEqual({ coins: 100, earned: false });
  });

  it("shows the stored draw with its progress in words", () => {
    const records = recordsOf({
      missions: [
        drawnMission(TODAY, { position: 2 }),
        drawnMission(TODAY, {
          position: 1,
          missionId: "full-day-logged",
          category: "logging",
          family: "days-logged",
          parameters: { with: "full" },
          name: "A full day logged",
          amount: 1,
        }),
        drawnMission(MONDAY, {
          period: "week",
          missionId: "weight-logged-5-days",
          category: "weight",
          family: "days-logged",
          parameters: { with: "weight" },
          name: "Weight logged on 5 days",
          amount: 5,
          coins: 40,
        }),
      ],
    });
    const history = historyOf({
      workouts: [pushUps(2, TODAY, 18)],
      days: [weighedDay(MONDAY, 95), weighedDay(TODAY, 95)],
    });
    const shown = currentMissions(records, history, CATALOGUE, TODAY);

    expect(
      shown.day.missions.map((each) => [each.mission.missionId, each.text]),
    ).toEqual([
      ["full-day-logged", "Not yet"],
      ["push-ups-30", "18 of 30 push-ups"],
    ]);
    expect(shown.week.missions[0]).toMatchObject({
      value: 1,
      completed: false,
      text: "1 of 5",
    });
  });

  it("is empty without a start day", () => {
    const shown = currentMissions(NO_REWARD_RECORDS, IN_USE, CATALOGUE, TODAY);

    expect(shown.day.missions).toEqual([]);
    expect(shown.week.missions).toEqual([]);
  });
});

describe("mission progress", () => {
  it("names a mission by its period and its id", () => {
    const week = drawnMission(MONDAY, { period: "week", missionId: "runs-3" });

    expect(missionSourceId(drawnMission(TODAY))).toBe("2026-11-17:push-ups-30");
    expect(missionSourceId(week)).toBe("2026-W47:runs-3");
    expect(missionSourceOf("2026-W47:runs-3")).toEqual({
      periodKey: "2026-W47",
      period: "week",
      missionId: "runs-3",
    });
    expect(missionSourceOf("2026-11-17")).toBeNull();
  });

  it("reaches an amount at the amount, not a hair under it", () => {
    expect(reachesAmount(2, 2)).toBe(true);
    expect(reachesAmount(0.1 + 0.2, 0.3)).toBe(true);
    expect(reachesAmount(1.99, 2)).toBe(false);
  });

  it("rounds a value down and groups thousands", () => {
    const steps = drawnMission(TODAY, {
      family: "steps",
      name: "8,000 steps",
      amount: 8000,
    });
    const water = drawnMission(TODAY, {
      family: "water-litres",
      name: "2 litres of water",
      amount: 2,
    });
    const run = drawnMission(TODAY, {
      family: "running-distance",
      name: "5 km run",
      amount: 5,
    });

    expect(progressOf(steps, 5300, false).text).toBe("5,300 of 8,000 steps");
    expect(progressOf(water, 1.75, false).text).toBe(
      "1.75 of 2 litres of water",
    );
    expect(progressOf(run, 4.99, false)).toMatchObject({
      value: 4.9,
      text: "4.9 of 5 km run",
    });
    expect(progressOf(steps, 9000, true).text).toBe("Done");
  });

  it("reads steps and a full day from the history", () => {
    const records = recordsOf({
      missions: [
        drawnMission(TODAY, {
          family: "steps",
          parameters: {},
          name: "8,000 steps",
          amount: 8000,
        }),
      ],
    });
    const history = historyOf({
      summaries: [testDailySummary(TODAY, { steps: 8000 })],
      days: [fullDay(TODAY)],
    });

    expect(sourcesOf(additionsOn(TODAY, records, history).coinEntries)).toEqual(
      [
        "mission 2026-11-17:push-ups-30 10 2026-11-17",
        "mission-bonus 2026-11-17 25 2026-11-17",
      ],
    );
  });
});
