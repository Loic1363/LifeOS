import { beforeEach, describe, expect, it } from "vitest";
import {
  type DemoStores,
  demoStores,
  scoreRepositoriesOf,
} from "../../../test/demo-stores.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { drinkingDay, soberDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  calendarDateRange,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import {
  type TrackingStart,
  milestonesStartAfter,
} from "../../domain/fresh-start/fresh-start-record.js";
import type { AchievementDefinition } from "../../domain/milestones/achievements/achievement.js";
import type { MissionCatalogue } from "../../domain/milestones/missions/mission.js";
import { wholeTotal } from "../../domain/score/whole-score.js";
import { GetStreak } from "../day-log/get-streak.js";
import { ReplaceDay } from "../day-log/replace-day.js";
import { GetAlcoholFreeStretch } from "../drinks/get-alcohol-free-stretch.js";
import { GetMilestones } from "../milestones/get-milestones.js";
import { MilestonesRunner } from "../milestones/milestones-runner.js";
import { RunMilestones } from "../milestones/run-milestones.js";
import { GetRecords } from "../records/get-records.js";
import { GetScore } from "../score/get-score.js";
import { ListScoreHistory } from "../score/list-score-history.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
} from "./tracking-start-reader.js";

const TODAY = unsafeCalendarDate(2026, 11, 17);
const NOON = new Date("2026-11-17T11:00:00Z");
const START = addDays(TODAY, -3);
const RESET_AT = new Date("2026-11-14T09:30:00Z");

const DISTANCE: AchievementDefinition = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [
    { tier: "bronze", threshold: 25 },
    { tier: "silver", threshold: 100 },
  ],
  parameters: {},
};

const MISSIONS: MissionCatalogue = {
  bonus: { day: 25, week: 100 },
  missions: [
    {
      id: "weight-logged",
      period: "day",
      category: "weight",
      name: "Weight logged",
      family: "days-logged",
      parameters: { with: "weight" },
      amount: { kind: "fixed", value: 1 },
      coins: 10,
    },
  ],
};

function startedOn(
  startDate: CalendarDate,
  milestones: "kept" | "restarted" = "kept",
): TrackingStartReader {
  const start: TrackingStart = {
    startDate,
    resetAt: RESET_AT,
    milestonesFrom: milestonesStartAfter(
      startDate,
      milestones === "restarted" ? ["milestones"] : [],
    ),
  };
  return { load: () => Promise.resolve(start) };
}

let stores: DemoStores;
let clock: FixedClock;

beforeEach(async () => {
  clock = new FixedClock(NOON);
  stores = await demoStores(TODAY, clock);
});

function engine(trackingStart: TrackingStartReader) {
  return new RunMilestones(
    scoreRepositoriesOf(stores),
    stores.milestones,
    [DISTANCE],
    clock,
    stores.rewards,
    MISSIONS,
    stores.profile,
    trackingStart,
  );
}

describe("the score with a tracking start date", () => {
  it("is the same as before for an installation that never reset", async () => {
    const before = await new GetScore(
      scoreRepositoriesOf(stores),
      clock,
    ).execute();
    const neverReset = await new GetScore(
      scoreRepositoriesOf(stores),
      clock,
      NEVER_RESET,
    ).execute();

    expect(neverReset).toEqual(before);
  });

  it("counts only the days since the start, over the same 30-day window", async () => {
    const whole = await new GetScore(
      scoreRepositoriesOf(stores),
      clock,
    ).execute();
    const counted = await new GetScore(
      scoreRepositoriesOf(stores),
      clock,
      startedOn(START),
    ).execute();

    expect(counted.score.window).toEqual(whole.score.window);
    expect(wholeTotal(counted.score)).toBeLessThan(wholeTotal(whole.score));
    expect(wholeTotal(counted.score)).toBeGreaterThan(0);
    expect(wholeTotal(counted.earlier)).toBe(0);
  });

  it("leaves the weeks that ended before the start out of the history", async () => {
    const history = new ListScoreHistory(
      scoreRepositoriesOf(stores),
      clock,
      startedOn(START),
    );

    const weeks = await history.execute("2026-09-01", "2026-11-17");
    const all = await new ListScoreHistory(
      scoreRepositoriesOf(stores),
      clock,
    ).execute("2026-09-01", "2026-11-17");

    expect(all).toHaveLength(12);
    expect(weeks.map((week) => formatCalendarDate(week.date))).toEqual([
      "2026-11-15",
      "2026-11-17",
    ]);
  });
});

describe("the milestones with a tracking start date", () => {
  it("freeze the days from the start date and grant nothing for the kept history", async () => {
    const whole = await engine(NEVER_RESET).execute();
    await stores.milestones.removeAll();
    await stores.rewards.startOver(START);

    const counted = await engine(startedOn(START)).execute();

    expect(whole.unlockedTiers.map((tier) => tier.tier)).toEqual([
      "bronze",
      "silver",
    ]);
    expect(counted.unlockedTiers).toEqual([]);
    expect(counted.dailyXp.map((day) => formatCalendarDate(day.date))).toEqual([
      "2026-11-14",
      "2026-11-15",
    ]);
    expect(counted.levelUps).toEqual([]);
    expect(counted.traitWeeks).toEqual([]);
  });

  it("store for a day the total that the score route shows", async () => {
    await stores.milestones.removeAll();
    const counted = await engine(startedOn(START)).execute();
    const getScore = new GetScore(
      scoreRepositoriesOf(stores),
      clock,
      startedOn(START),
    );

    for (const day of counted.dailyXp) {
      const view = await getScore.execute(formatCalendarDate(day.date));
      expect(day.score).toBe(wholeTotal(view.score));
    }
  });

  it("grant nothing on the day of a fresh start that restarts them: they count from the next day", async () => {
    await stores.milestones.removeAll();
    await stores.rewards.startOver(addDays(TODAY, 1));
    const restarted = startedOn(TODAY, "restarted");
    const run = engine(restarted);
    const milestones = new GetMilestones(
      scoreRepositoriesOf(stores),
      stores.milestones,
      [DISTANCE],
      new MilestonesRunner(run),
      clock,
      stores.rewards,
      MISSIONS,
      stores.profile,
      restarted,
    );

    const additions = await run.execute();
    const character = await milestones.character();

    expect(additions).toMatchObject({
      dailyXp: [],
      unlockedTiers: [],
      levelUps: [],
      traitWeeks: [],
      rewards: { missions: [], coinEntries: [] },
    });
    expect(character.progress.level).toBe(1);
    expect(character.progress.stage).toBe(1);
    expect(character.balance).toBe(0);
    expect(character.badges.unlocked).toBe(0);
    expect(character.pendingXp).toEqual([]);
    expect(character.missions.day.missions).toEqual([]);
  });

  it("start the experience and the missions the day after such a fresh start", async () => {
    await stores.milestones.removeAll();
    await stores.rewards.startOver(addDays(START, 1));

    const counted = await engine(startedOn(START, "restarted")).execute();

    expect(counted.dailyXp.map((day) => formatCalendarDate(day.date))).toEqual([
      "2026-11-15",
    ]);
    expect(
      counted.rewards.missions.map((mission) =>
        formatCalendarDate(mission.periodStart),
      ),
    ).toEqual(["2026-11-16"]);
  });

  it("show level 1 and draw missions from the kept habits when the missions start today", async () => {
    await stores.milestones.removeAll();
    await stores.rewards.startOver(TODAY);
    const run = engine(startedOn(TODAY));
    const runner = new MilestonesRunner(run);
    const milestones = new GetMilestones(
      scoreRepositoriesOf(stores),
      stores.milestones,
      [DISTANCE],
      runner,
      clock,
      stores.rewards,
      MISSIONS,
      stores.profile,
      startedOn(TODAY),
    );
    await run.execute();

    const character = await milestones.character();

    expect(character.progress.level).toBe(1);
    expect(character.progress.stage).toBe(1);
    expect(character.balance).toBeGreaterThanOrEqual(0);
    expect(character.badges.unlocked).toBe(0);
    expect(
      character.missions.day.missions.map(
        (progress) => progress.mission.missionId,
      ),
    ).toEqual(["weight-logged"]);
  });
});

describe("the streaks with a tracking start date", () => {
  const days = calendarDateRange(addDays(TODAY, -9), TODAY).map(soberDay);

  it("count the logged days since the start only", async () => {
    const dayLogs = new FakeDayLogRepository(days);

    expect(await new GetStreak(dayLogs, clock).execute()).toEqual({
      current: 10,
      longest: 10,
    });
    expect(
      await new GetStreak(dayLogs, clock, startedOn(START)).execute(),
    ).toEqual({ current: 4, longest: 4 });
  });

  it("give the record of the longest streak since the start, and keep the Garmin records", async () => {
    const dayLogs = new FakeDayLogRepository(days);
    const whole = await new GetRecords(
      dayLogs,
      stores.garminRecords,
      stores.gym,
      clock,
    ).execute();
    const counted = await new GetRecords(
      dayLogs,
      stores.garminRecords,
      stores.gym,
      clock,
      startedOn(START),
    ).execute();

    expect(counted.longestStreak).not.toEqual(whole.longestStreak);
    expect(counted.longestRun).toEqual(whole.longestRun);
    expect(counted.bestSleep).toEqual(whole.bestSleep);
  });

  it("give the lowest weight since the start, and keep the records of steps, running weeks and gym sessions", async () => {
    const dayLogs = new FakeDayLogRepository([
      { ...emptyDayLog(addDays(START, -2)), weightKg: 95 },
      { ...emptyDayLog(START), weightKg: 99.5 },
      { ...emptyDayLog(TODAY), weightKg: 98.7 },
    ]);
    const whole = await new GetRecords(
      dayLogs,
      stores.garminRecords,
      stores.gym,
      clock,
    ).execute();
    const counted = await new GetRecords(
      dayLogs,
      stores.garminRecords,
      stores.gym,
      clock,
      startedOn(START),
    ).execute();

    expect(whole.lowestWeight).toEqual({
      date: addDays(START, -2),
      weightKg: 95,
    });
    expect(counted.lowestWeight).toEqual({ date: TODAY, weightKg: 98.7 });
    expect(counted.mostSteps).not.toBeNull();
    expect(counted.bestRunningWeek).not.toBeNull();
    expect(counted.mostGymSessions).not.toBeNull();
    expect(counted.mostSteps).toEqual(whole.mostSteps);
    expect(counted.bestRunningWeek).toEqual(whole.bestRunningWeek);
    expect(counted.mostGymSessions).toEqual(whole.mostGymSessions);
  });

  it("do not count a day that only holds an estimated weight", async () => {
    const dayLogs = new FakeDayLogRepository([
      ...days.slice(0, 5),
      {
        ...emptyDayLog(addDays(TODAY, -4)),
        weightKg: 100,
        weightEstimated: true,
      },
      ...days.slice(6),
    ]);

    expect(await new GetStreak(dayLogs, clock).execute()).toEqual({
      current: 4,
      longest: 5,
    });
  });
});

describe("the alcohol-free timer with a tracking start date", () => {
  it("counts from the fresh start when no drink was recorded since", async () => {
    const dayLogs = new FakeDayLogRepository([drinkingDay(addDays(TODAY, -6))]);

    const stretch = await new GetAlcoholFreeStretch(
      dayLogs,
      clock,
      startedOn(START),
    ).execute();

    expect(stretch).toEqual({
      state: "counting",
      countedFrom: "fresh_start",
      currentStretchStart: RESET_AT,
      lastDrinkDay: null,
      longestStretch: { start: RESET_AT, end: null },
    });
  });

  it("counts from the last drink once one is recorded after the fresh start", async () => {
    const dayLogs = new FakeDayLogRepository([
      drinkingDay(addDays(TODAY, -6)),
      drinkingDay(addDays(TODAY, -1)),
    ]);

    const stretch = await new GetAlcoholFreeStretch(
      dayLogs,
      clock,
      startedOn(START),
    ).execute();

    expect(stretch).toMatchObject({
      state: "counting",
      countedFrom: "last_drink",
      lastDrinkDay: addDays(TODAY, -1),
      longestStretch: { start: RESET_AT },
    });
  });
});

describe("saving a day that holds an estimated weight", () => {
  const DAY = addDays(TODAY, -2);

  function estimated() {
    return new FakeDayLogRepository([
      { ...emptyDayLog(DAY), weightKg: 100.3, weightEstimated: true },
    ]);
  }

  const UNTOUCHED = {
    date: formatCalendarDate(DAY),
    weightKg: 100.3,
    drinks: [],
    drinkTimes: { beer: [], wine: [], spirits: [] },
    outings: [],
    mood: 4,
    energy: null,
    memo: null,
  };

  it("keeps the estimate when the weight was not touched", async () => {
    const dayLogs = estimated();

    const view = await new ReplaceDay(dayLogs, clock).execute({
      ...UNTOUCHED,
      weightEstimated: true,
    });

    expect(view.day).toMatchObject({ weightKg: 100.3, weightEstimated: true });
    expect(view.logged).toBe(true);
  });

  it("makes the weight real when another weight is typed", async () => {
    const dayLogs = estimated();

    const view = await new ReplaceDay(dayLogs, clock).execute({
      ...UNTOUCHED,
      weightKg: 99.8,
      weightEstimated: true,
    });

    expect(view.day).toMatchObject({ weightKg: 99.8, weightEstimated: false });
  });

  it("makes the weight real when the same value is typed again", async () => {
    const dayLogs = estimated();

    const view = await new ReplaceDay(dayLogs, clock).execute({
      ...UNTOUCHED,
      weightEstimated: false,
    });

    expect(view.day.weightEstimated).toBe(false);
  });

  it("cannot invent an estimate on a day that had none", async () => {
    const dayLogs = new FakeDayLogRepository();

    const view = await new ReplaceDay(dayLogs, clock).execute({
      ...UNTOUCHED,
      weightEstimated: true,
    });

    expect(view.day.weightEstimated).toBe(false);
  });

  it("keeps a day that only holds its estimate, and does not call it logged", async () => {
    const dayLogs = estimated();

    const view = await new ReplaceDay(dayLogs, clock).execute({
      ...UNTOUCHED,
      mood: null,
      weightEstimated: true,
    });

    expect(view.logged).toBe(false);
    expect(await dayLogs.find(DAY)).toMatchObject({ weightEstimated: true });
  });
});
