import { beforeEach, describe, expect, it } from "vitest";
import { FakeFreshStartRepository } from "../../../test/fake-fresh-start-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "../../../test/fake-learning-repositories.js";
import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity } from "../../../test/garmin-records.js";
import { HOME_ROUTINE } from "../../../test/gym-records.js";
import { day, told } from "../../../test/plan-samples.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { PlanDraft } from "../../domain/plans/plan.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { ActOnOccurrence } from "./act-on-occurrence.js";
import { GetPlanDay } from "./get-plan-day.js";
import { GetPlanStatistics } from "./get-plan-statistics.js";
import { ManagePlans, type NewPlan } from "./manage-plans.js";
import { PlanHistorySinceLastReset } from "./plan-history-start.js";
import { PlanTimelines } from "./plan-timelines.js";
import type { PlanSummary } from "./plan-views.js";
import { SettlePlans } from "./settle-plans.js";

const NOON = "T11:00:00Z";

const TIDY: NewPlan = {
  category: "home",
  name: "Tidy the room",
  link: null,
  rhythm: { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
  targetKm: null,
  startsOn: null,
};

const GYM_ON_TUESDAY: NewPlan = {
  category: "gym",
  name: "Gym",
  link: null,
  rhythm: {
    kind: "weekdays",
    weekdays: [2],
    startTime: "19:00",
    endTime: "20:00",
  },
  targetKm: null,
  startsOn: null,
};

const RUN_ON_SATURDAY: NewPlan = {
  category: "running",
  name: "Long run",
  link: null,
  rhythm: { kind: "weekdays", weekdays: [6], startTime: null, endTime: null },
  targetKm: 8,
  startsOn: null,
};

interface World {
  readonly clock: FixedClock;
  readonly plans: FakePlanRepository;
  readonly gym: FakeGymRepository;
  readonly garmin: FakeGarminRecordRepository;
  readonly learning: FakeLearningStore;
  readonly freshStart: FakeFreshStartRepository;
  readonly manage: ManagePlans;
  readonly act: ActOnOccurrence;
  readonly settle: SettlePlans;
  readonly planDay: GetPlanDay;
  readonly statistics: GetPlanStatistics;
}

function worldOn(date: string): World {
  const clock = new FixedClock(new Date(`${date}${NOON}`));
  const plans = new FakePlanRepository();
  const gym = new FakeGymRepository();
  const garmin = new FakeGarminRecordRepository();
  const learning = createFakeLearningStore();
  const freshStart = new FakeFreshStartRepository();
  const timelines = new PlanTimelines(
    plans,
    {
      gym,
      garminRecords: garmin,
      series: learning.series,
      books: learning.books,
    },
    new PlanHistorySinceLastReset(freshStart),
  );
  return {
    clock,
    plans,
    gym,
    garmin,
    learning,
    freshStart,
    manage: new ManagePlans(
      plans,
      timelines,
      { gym, series: learning.series, books: learning.books },
      clock,
    ),
    act: new ActOnOccurrence(plans, timelines, clock),
    settle: new SettlePlans(plans, timelines, clock),
    planDay: new GetPlanDay(timelines, clock),
    statistics: new GetPlanStatistics(timelines, clock),
  };
}

function moveTo(world: World, date: string): void {
  world.clock.moveTo(new Date(`${date}${NOON}`));
}

async function added(world: World, plan: NewPlan): Promise<PlanSummary> {
  const summary = await world.manage.add(plan);
  if (summary === null) {
    throw new Error("The plan was not added");
  }
  return summary;
}

async function summaryOf(world: World, planId: number): Promise<PlanSummary> {
  const { plans } = await world.manage.list();
  const summary = plans.find(({ plan }) => plan.id === planId);
  if (summary === undefined) {
    throw new Error(`No plan has the id ${String(planId)}`);
  }
  return summary;
}

function nextText(summary: PlanSummary): string | null {
  return summary.next === null ? null : told(summary.next.occurrence);
}

async function storedTexts(world: World): Promise<readonly string[]> {
  return (await world.plans.listOccurrences()).map(
    (row) => `${told(row)} by ${row.resolvedBy ?? "nobody"}`,
  );
}

async function gymSessionOn(world: World, date: CalendarDate): Promise<void> {
  const exerciseId = world.gym.builtIn("pushUp").id;
  await world.gym.addWorkout({
    day: date,
    routineId: null,
    startMinute: null,
    durationSeconds: null,
    notes: null,
    sets: [1, 2, 3].map(() => ({
      exerciseId,
      reps: 8,
      seconds: null,
      weightKg: null,
    })),
  });
}

function refusedPaths(error: unknown): readonly string[] {
  if (!(error instanceof InvalidInputError)) {
    throw error;
  }
  return error.issues.map((issue) => issue.path.join("."));
}

async function refusal(action: Promise<unknown>): Promise<readonly string[]> {
  try {
    await action;
  } catch (error) {
    return refusedPaths(error);
  }
  return [];
}

describe("creating a plan", () => {
  let world: World;

  beforeEach(() => {
    world = worldOn("2026-12-01");
  });

  it("offers the four home presets", () => {
    expect(world.manage.presets().map((preset) => preset.name)).toEqual([
      "Tidy the room",
      "Vacuum",
      "Clean",
      "Change the sheets",
    ]);
  });

  it("starts today, with its first occurrence and no streak", async () => {
    const summary = await added(world, TIDY);

    expect(formatCalendarDate(summary.plan.activeFrom)).toBe("2026-12-01");
    expect(nextText(summary)).toBe("2026-12-01 planned");
    expect(summary.streak).toEqual({ current: 0, best: 0 });
    expect(summary.recent).toEqual([]);
  });

  it("can start on a later day, never in the past", async () => {
    const later = await added(world, { ...TIDY, startsOn: "2026-12-05" });

    expect(nextText(later)).toBe("2026-12-05 planned");
    expect(
      await refusal(world.manage.add({ ...TIDY, startsOn: "2026-11-30" })),
    ).toEqual(["startsOn"]);
  });

  it("refuses an invalid plan and a link to something that does not exist", async () => {
    expect(await refusal(world.manage.add({ ...TIDY, name: " " }))).toEqual([
      "name",
    ]);
    expect(
      await refusal(
        world.manage.add({
          ...GYM_ON_TUESDAY,
          link: { kind: "routine", id: 99 },
        }),
      ),
    ).toEqual(["link.id"]);
  });

  it("names the routine a gym plan is linked to", async () => {
    const routine = await world.gym.addRoutine(HOME_ROUTINE);
    const summary = await added(world, {
      ...GYM_ON_TUESDAY,
      link: { kind: "routine", id: routine.id },
    });

    expect(summary.linkName).toBe(routine.name);
  });
});

describe("acting on an occurrence", () => {
  it("marks it done, counts the next one from that day and starts the streak", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, TIDY);
    moveTo(world, "2026-12-03");

    const done = await world.act.execute(plan.id, "2026-12-01", {
      action: "done",
      doneOn: null,
      to: null,
    });

    expect(done && told(done.occurrence)).toBe("2026-12-01 done on 2026-12-03");
    const summary = await summaryOf(world, plan.id);
    expect(nextText(summary)).toBe("2026-12-13 planned");
    expect(summary.streak).toEqual({ current: 1, best: 1 });
    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-03 by manual",
    ]);
  });

  it("refuses what the occurrence cannot take and answers nothing for an unknown plan", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, TIDY);
    const act = (action: "done" | "postpone", to: string | null = null) =>
      world.act.execute(plan.id, "2026-12-11", { action, doneOn: null, to });

    expect(await refusal(act("done"))).toEqual(["action"]);
    expect(
      await refusal(
        world.act.execute(plan.id, "2026-12-01", {
          action: "postpone",
          doneOn: null,
          to: null,
        }),
      ),
    ).toEqual(["to"]);
    expect(
      await world.act.execute(99, "2026-12-01", {
        action: "decline",
        doneOn: null,
        to: null,
      }),
    ).toBeNull();
  });

  it("postpones one occurrence without changing the plan", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);

    const moved = await world.act.execute(plan.id, "2026-12-01", {
      action: "postpone",
      doneOn: null,
      to: "2026-12-03",
    });

    expect(moved && formatCalendarDate(moved.occurrence.plannedOn)).toBe(
      "2026-12-03",
    );
    expect(moved?.limits.actions).toContain("reset");
    expect((await world.plans.find(plan.id))?.rhythm).toEqual(plan.rhythm);
    const { plans } = await world.manage.list();
    expect(plans[0]?.next?.occurrence.state).toBe("postponed");
  });
});

describe("automatic validation", () => {
  it("validates a gym occurrence from a session saved that day", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);

    await gymSessionOn(world, day("2026-12-01"));
    await world.settle.execute();

    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-01 by automatic",
    ]);
    expect((await summaryOf(world, plan.id)).streak.current).toBe(1);
  });

  it("validates a running occurrence from a synced run that meets the distance", async () => {
    const world = worldOn("2026-12-05");
    await added(world, RUN_ON_SATURDAY);

    await world.garmin.upsertActivities(
      [testActivity(1, day("2026-12-05"), { distanceM: 5000 })],
      world.clock.now(),
    );
    await world.settle.execute();
    expect(await storedTexts(world)).toEqual([]);

    await world.garmin.upsertActivities(
      [testActivity(2, day("2026-12-05"), { distanceM: 8040 })],
      world.clock.now(),
    );
    await world.settle.execute();
    expect(await storedTexts(world)).toEqual([
      "2026-12-05 done on 2026-12-05 by automatic",
    ]);
  });

  it("turns a miss into a done when the run is synced after the day", async () => {
    const world = worldOn("2026-12-05");
    await added(world, RUN_ON_SATURDAY);
    moveTo(world, "2026-12-07");
    await world.settle.execute();
    expect(await storedTexts(world)).toEqual([
      "2026-12-05 missed by automatic",
    ]);

    await world.garmin.upsertActivities(
      [testActivity(1, day("2026-12-05"), { distanceM: 9000 })],
      world.clock.now(),
    );
    await world.settle.execute();

    expect(await storedTexts(world)).toEqual([
      "2026-12-05 done on 2026-12-05 by automatic",
    ]);
  });

  it("lets a manual correction win over the data, until it is handed back", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);
    await gymSessionOn(world, day("2026-12-01"));
    await world.settle.execute();

    await world.act.execute(plan.id, "2026-12-01", {
      action: "decline",
      doneOn: null,
      to: null,
    });
    await world.settle.execute();
    expect(await storedTexts(world)).toEqual(["2026-12-01 declined by manual"]);

    await world.act.execute(plan.id, "2026-12-01", {
      action: "reset",
      doneOn: null,
      to: null,
    });
    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-01 by automatic",
    ]);
  });

  it("advances a reading goal from the pages logged, for the linked book or for every book", async () => {
    const world = worldOn("2026-11-30");
    const book = (title: string) =>
      world.learning.books.add({
        title,
        authors: [],
        language: "english",
        pageCount: 400,
        status: "in_progress",
        finishedOn: null,
        openLibraryWorkKey: null,
        openLibraryEditionKey: null,
        cover: null,
      });
    const first = await book("Project Hail Mary");
    const second = await book("Dune");
    const pages = (unit: "pages", link: NewPlan["link"]): NewPlan => ({
      category: "reading",
      name: "Read",
      link,
      rhythm: { kind: "goal", period: "week", unit, amount: 100 },
      targetKm: null,
      startsOn: null,
    });
    const every = await added(world, pages("pages", null));
    const linked = await added(
      world,
      pages("pages", { kind: "book", id: second.id }),
    );

    await world.learning.books.saveMark(first.id, {
      day: day("2026-12-01"),
      page: 70,
    });
    await world.learning.books.saveMark(second.id, {
      day: day("2026-12-02"),
      page: 45,
    });
    moveTo(world, "2026-12-02");

    const progressOf = async (planId: number) => {
      const summary = await summaryOf(world, planId);
      return [
        summary.current?.occurrence.state,
        summary.current?.occurrence.amount,
      ];
    };
    expect(await progressOf(every.plan.id)).toEqual(["done", 115]);
    expect(await progressOf(linked.plan.id)).toEqual(["planned", 45]);
    expect(linked.linkName).toBe("Dune");
  });

  it("advances a series goal from the episodes logged", async () => {
    const world = worldOn("2026-11-30");
    const series = await world.learning.series.add({
      tvmazeId: 526,
      name: "The Office",
      premiered: null,
      ended: null,
      network: null,
      tvmazeUrl: null,
      status: "in_progress",
      cover: null,
      takenAt: world.clock.now(),
      episodes: [
        { tvmazeId: 1, season: 1, number: 1, title: "Pilot", airDate: null },
      ],
    });
    const episodeId = series.episodes[0]?.id ?? 0;
    const { plan } = await added(world, {
      category: "series",
      name: "Episodes",
      link: { kind: "series", id: series.id },
      rhythm: { kind: "goal", period: "week", unit: "episodes", amount: 2 },
      targetKm: null,
      startsOn: null,
    });

    for (const date of ["2026-11-30", "2026-12-01"]) {
      await world.learning.series.addViewing({
        episodeId,
        day: day(date),
        audioLanguage: "english",
        subtitles: "none",
      });
    }
    moveTo(world, "2026-12-01");
    await world.settle.execute();

    expect(await storedTexts(world)).toEqual([
      "2026-12-06 done on 2026-12-01 by automatic",
    ]);
    expect((await summaryOf(world, plan.id)).current?.occurrence.amount).toBe(
      2,
    );
  });
});

describe("changing a plan", () => {
  async function gymWithHistory(): Promise<{ world: World; planId: number }> {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);
    await gymSessionOn(world, day("2026-12-01"));
    moveTo(world, "2026-12-10");
    return { world, planId: plan.id };
  }

  const toThursday: PlanDraft = {
    ...GYM_ON_TUESDAY,
    name: "Gym",
    rhythm: {
      kind: "weekdays",
      weekdays: [4],
      startTime: "19:00",
      endTime: "20:00",
    },
  };

  it("settles what the old rhythm produced, then counts the new rhythm from today", async () => {
    const { world, planId } = await gymWithHistory();

    const summary = await world.manage.update(planId, toThursday);

    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-01 by automatic",
      "2026-12-08 missed by automatic",
    ]);
    expect(summary && formatCalendarDate(summary.plan.activeFrom)).toBe(
      "2026-12-10",
    );
    expect(summary && nextText(summary)).toBe("2026-12-10 planned");
    expect(summary?.recent.map(told)).toEqual([
      "2026-12-01 done on 2026-12-01",
      "2026-12-08 missed",
    ]);
  });

  it("keeps the day it counts from, and the name its history was stored with, when only the name or the times change", async () => {
    const { world, planId } = await gymWithHistory();

    const summary = await world.manage.update(planId, {
      ...GYM_ON_TUESDAY,
      name: "Evening gym",
      rhythm: {
        kind: "weekdays",
        weekdays: [2],
        startTime: "18:00",
        endTime: "19:00",
      },
    });

    expect(summary && formatCalendarDate(summary.plan.activeFrom)).toBe(
      "2026-12-01",
    );
    expect(summary?.next?.occurrence.snapshot).toMatchObject({
      title: "Evening gym",
      startMinute: 1080,
    });
    expect(
      (await world.plans.listOccurrences()).map((row) => row.snapshot.title),
    ).toEqual(["Gym", "Gym"]);
  });

  it("refuses to change the category, and to edit an archived plan", async () => {
    const { world, planId } = await gymWithHistory();

    expect(
      await refusal(world.manage.update(planId, { ...TIDY, name: "Gym" })),
    ).toEqual(["category"]);
    await world.manage.setStatus(planId, "archived");
    expect(await refusal(world.manage.update(planId, toThursday))).toEqual([
      "status",
    ]);
    expect(await world.manage.update(99, toThursday)).toBeNull();
  });

  it("pauses a plan: nothing is planned until it is resumed, and nothing is missed meanwhile", async () => {
    const { world, planId } = await gymWithHistory();

    const paused = await world.manage.setStatus(planId, "paused");
    expect(paused?.next).toBeNull();
    expect(
      paused && formatCalendarDate(paused.plan.pausedOn ?? day("2000-01-01")),
    ).toBe("2026-12-10");

    moveTo(world, "2026-12-30");
    await world.settle.execute();
    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-01 by automatic",
      "2026-12-08 missed by automatic",
    ]);

    const resumed = await world.manage.setStatus(planId, "active");
    expect(resumed && formatCalendarDate(resumed.plan.activeFrom)).toBe(
      "2026-12-30",
    );
    expect(resumed && nextText(resumed)).toBe("2027-01-05 planned");
  });

  it("forgets a postponed occurrence that was still open when the plan is paused", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);
    await world.act.execute(plan.id, "2026-12-01", {
      action: "postpone",
      doneOn: null,
      to: "2026-12-03",
    });

    await world.manage.setStatus(plan.id, "paused");

    expect(await storedTexts(world)).toEqual([]);
  });

  it("archives a plan with its history, and restores it from today", async () => {
    const { world, planId } = await gymWithHistory();

    const archived = await world.manage.setStatus(planId, "archived");
    expect(archived?.next).toBeNull();
    expect(archived?.recent).toHaveLength(2);
    expect((await world.planDay.execute()).hasPlans).toBe(false);
    expect(
      (await world.statistics.execute()).plans.map((entry) => [
        entry.plan.id,
        entry.figures.counts.done,
        entry.figures.counts.missed,
      ]),
    ).toEqual([[planId, 1, 1]]);

    moveTo(world, "2026-12-14");
    const restored = await world.manage.setStatus(planId, "active");
    expect(restored && nextText(restored)).toBe("2026-12-15 planned");
    expect(restored?.recent).toHaveLength(2);
  });
});

describe("the plans of a day", () => {
  it("says so when there is no plan, and what comes next when nothing is planned today", async () => {
    const world = worldOn("2026-12-02");
    expect(await world.planDay.execute()).toMatchObject({
      hasPlans: false,
      items: [],
      next: null,
    });

    await added(world, GYM_ON_TUESDAY);
    const view = await world.planDay.execute();
    expect(view.hasPlans).toBe(true);
    expect(view.items).toEqual([]);
    expect(view.next && told(view.next.occurrence)).toBe("2026-12-08 planned");
  });

  it("lists what is overdue before what is planned today, with their actions", async () => {
    const world = worldOn("2026-12-01");
    await added(world, TIDY);
    moveTo(world, "2026-12-08");
    await added(world, GYM_ON_TUESDAY);

    const view = await world.planDay.execute();

    expect(
      view.items.map((item) => [
        item.occurrence.snapshot.title,
        told(item.occurrence),
        item.overdueSince && formatCalendarDate(item.overdueSince),
      ]),
    ).toEqual([
      ["Tidy the room", "2026-12-11 planned", "2026-12-05"],
      ["Gym", "2026-12-08 planned", null],
    ]);
    expect(view.items[0]?.limits.actions).toEqual([
      "done",
      "decline",
      "postpone",
    ]);
  });

  it("shows a past day as it was, without what is overdue today", async () => {
    const world = worldOn("2026-12-01");
    await added(world, TIDY);
    moveTo(world, "2026-12-08");

    const view = await world.planDay.execute("2026-12-01");

    expect(view.items.map((item) => told(item.occurrence))).toEqual([
      "2026-12-01 missed",
    ]);
  });
});

describe("statistics", () => {
  it("covers 12 weeks unless 4, 26 or 52 are asked", async () => {
    const world = worldOn("2026-12-30");

    expect((await world.statistics.execute()).weeks).toBe(12);
    expect((await world.statistics.execute(4)).span.from).toEqual(
      day("2026-12-07"),
    );
    expect(await refusal(world.statistics.execute(5))).toEqual(["weeks"]);
  });

  it("gives the rates of each plan and of all plans", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);
    await gymSessionOn(world, day("2026-12-01"));
    await gymSessionOn(world, day("2026-12-15"));
    moveTo(world, "2026-12-23");

    const view = await world.statistics.execute();

    expect(view.overall.counts).toEqual({
      done: 2,
      declined: 0,
      missed: 2,
      postponed: 0,
    });
    expect(view.overall.rates.success).toBe(0.5);
    expect(view.plans[0]).toMatchObject({
      plan: { id: plan.id },
      figures: { rates: { success: 0.5, missed: 0.5, declined: 0 } },
    });
  });
});

describe("after a fresh start that reset the plans history", () => {
  it("derives nothing before the day of the reset", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);
    moveTo(world, "2026-12-20");
    world.freshStart.resets.push({
      performedAt: world.clock.now(),
      startDate: day("2026-12-20"),
      categories: ["plans"],
      backup: { name: "lifeos-pre-reset", createdAt: world.clock.now() },
      todayWeightKg: 99,
      estimatedDays: 0,
    });

    await world.settle.execute();

    expect(await storedTexts(world)).toEqual([]);
    expect(nextText(await summaryOf(world, plan.id))).toBe(
      "2026-12-22 planned",
    );
  });
});
