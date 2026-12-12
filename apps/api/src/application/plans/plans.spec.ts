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
import type { RhythmDraft } from "../../domain/plans/plan-rhythm.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { ActOnOccurrence } from "./act-on-occurrence.js";
import { GetPlanDay, type PlanDayView } from "./get-plan-day.js";
import { GetPlanStatistics } from "./get-plan-statistics.js";
import { ManagePlans, type NewPlan, type PlanPreview } from "./manage-plans.js";
import { PlanHistorySinceLastReset } from "./plan-history-start.js";
import { PlanTimelines } from "./plan-timelines.js";
import type { PeriodView, PlanSummary } from "./plan-views.js";
import { SettlePlans } from "./settle-plans.js";

const NOON = "T11:00:00Z";

type FixedDaysDraft = Extract<RhythmDraft, { kind: "weekdays" }>;

function fixedDays(
  weekdays: readonly number[],
  changes: Partial<FixedDaysDraft> = {},
): FixedDaysDraft {
  return {
    kind: "weekdays",
    weekdays,
    everyWeeks: 1,
    startTime: null,
    endTime: null,
    endsOn: null,
    ...changes,
  };
}

function times(
  amount: number,
  period: "week" | "month" = "week",
  everyWeeks = 1,
): RhythmDraft {
  return { kind: "frequency", period, everyWeeks, unit: "times", amount };
}

function amountAWeek(unit: string, amount: number): RhythmDraft {
  return { kind: "frequency", period: "week", everyWeeks: 1, unit, amount };
}

const TIDY: NewPlan = {
  category: "home",
  name: "Tidy the room",
  link: null,
  rhythm: times(1),
  targetKm: null,
  startsOn: null,
};

const STRETCHING: NewPlan = {
  category: "other",
  name: "Stretching",
  link: null,
  rhythm: times(3),
  targetKm: null,
  startsOn: null,
};

const PLANTS_ON_TUESDAY: NewPlan = {
  category: "home",
  name: "Water the plants",
  link: null,
  rhythm: fixedDays([2]),
  targetKm: null,
  startsOn: null,
};

const GYM_ON_TUESDAY: NewPlan = {
  category: "gym",
  name: "Gym",
  link: null,
  rhythm: fixedDays([2], { startTime: "19:00", endTime: "20:00" }),
  targetKm: null,
  startsOn: null,
};

const RUN_ON_SATURDAY: NewPlan = {
  category: "running",
  name: "Long run",
  link: null,
  rhythm: fixedDays([6]),
  targetKm: 8,
  startsOn: null,
};

const READING: NewPlan = {
  category: "reading",
  name: "Read",
  link: null,
  rhythm: amountAWeek("pages", 100),
  targetKm: null,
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

function periodText(view: PeriodView | null): string | null {
  if (view === null) {
    return null;
  }
  const { period } = view;
  return `${formatCalendarDate(period.from)} to ${formatCalendarDate(period.to)}: ${String(period.amount)} of ${String(period.target)} ${period.unit}, ${period.standing}`;
}

function periodTexts(view: PlanDayView): readonly string[] {
  return view.periods.map(
    (period) => `${period.period.title}, ${periodText(period) ?? ""}`,
  );
}

function itemTexts(view: PlanDayView): readonly string[] {
  return view.items.map(
    (item) => `${item.occurrence.snapshot.title}, ${told(item.occurrence)}`,
  );
}

function previewedDates(preview: PlanPreview): readonly string[] {
  return preview.dates.map(formatCalendarDate);
}

function previewedPeriods(preview: PlanPreview): readonly string[] {
  return preview.periods.map(
    (period) =>
      `${formatCalendarDate(period.from)} to ${formatCalendarDate(period.to)}: ${String(period.amount)}`,
  );
}

async function storedTexts(world: World): Promise<readonly string[]> {
  return (await world.plans.listOccurrences()).map(
    (row) => `${told(row)} by ${row.resolvedBy ?? "nobody"}`,
  );
}

async function actOnTheNextTime(
  world: World,
  planId: number,
  action: "done" | "decline",
): Promise<void> {
  const time = (await summaryOf(world, planId)).period?.toActOn;
  if (time === undefined || time === null) {
    throw new Error("The period has no time left to act on");
  }
  await world.act.execute(planId, formatCalendarDate(time.occurrence.dueOn), {
    action,
    doneOn: null,
    to: null,
  });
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
    const summary = await added(world, PLANTS_ON_TUESDAY);

    expect(formatCalendarDate(summary.plan.activeFrom)).toBe("2026-12-01");
    expect(nextText(summary)).toBe("2026-12-01 planned");
    expect(summary.period).toBeNull();
    expect(summary.streak).toEqual({ current: 0, best: 0 });
    expect(summary.recent).toEqual([]);
  });

  it("can start on a later day, never in the past", async () => {
    const later = await added(world, {
      ...PLANTS_ON_TUESDAY,
      startsOn: "2026-12-05",
    });

    expect(formatCalendarDate(later.plan.activeFrom)).toBe("2026-12-05");
    expect(nextText(later)).toBe("2026-12-08 planned");
    expect(
      await refusal(
        world.manage.add({ ...PLANTS_ON_TUESDAY, startsOn: "2026-11-30" }),
      ),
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

  it("refuses an end date before the first day, and takes one on the first day", async () => {
    const endingOn = (endsOn: string, startsOn: string | null): NewPlan => ({
      ...PLANTS_ON_TUESDAY,
      rhythm: fixedDays([2], { endsOn }),
      startsOn,
    });

    expect(
      await refusal(world.manage.add(endingOn("2026-11-30", null))),
    ).toEqual(["rhythm.endsOn"]);
    expect(
      await refusal(world.manage.add(endingOn("2026-12-07", "2026-12-08"))),
    ).toEqual(["rhythm.endsOn"]);
    expect(await world.plans.list()).toEqual([]);

    const startingLater = await added(world, {
      ...PLANTS_ON_TUESDAY,
      startsOn: "2026-12-08",
    });
    expect(
      await refusal(
        world.manage.update(startingLater.plan.id, {
          ...PLANTS_ON_TUESDAY,
          rhythm: fixedDays([2], { endsOn: "2026-12-05" }),
        }),
      ),
    ).toEqual(["rhythm.endsOn"]);
    await world.manage.setStatus(startingLater.plan.id, "archived");

    const oneDay = await added(world, endingOn("2026-12-01", null));
    expect(nextText(oneDay)).toBe("2026-12-01 planned");
    moveTo(world, "2026-12-02");
    expect((await summaryOf(world, oneDay.plan.id)).next).toBeNull();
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
  it("marks it done, keeps the next one on its fixed day and starts the streak", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, PLANTS_ON_TUESDAY);

    const done = await world.act.execute(plan.id, "2026-12-01", {
      action: "done",
      doneOn: null,
      to: null,
    });

    expect(done && told(done.occurrence)).toBe("2026-12-01 done on 2026-12-01");
    const summary = await summaryOf(world, plan.id);
    expect(nextText(summary)).toBe("2026-12-08 planned");
    expect(summary.streak).toEqual({ current: 1, best: 1 });
    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-01 by manual",
    ]);
  });

  it("refuses what the occurrence cannot take and answers nothing for an unknown plan", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, PLANTS_ON_TUESDAY);
    const act = (action: "done" | "postpone", to: string | null = null) =>
      world.act.execute(plan.id, "2026-12-08", { action, doneOn: null, to });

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

describe("a frequency counted in times", () => {
  it("plans one occurrence per time, on no day, and reports them through the period", async () => {
    const world = worldOn("2026-11-30");
    const summary = await added(world, STRETCHING);

    expect(periodText(summary.period)).toBe(
      "2026-11-30 to 2026-12-06: 0 of 3 times, open",
    );
    expect(summary.period?.period).toMatchObject({ declined: 0, missed: 0 });
    expect(summary.period?.toActOn?.limits).toEqual({
      actions: ["done", "decline"],
      doneWithin: { from: day("2026-11-30"), to: day("2026-11-30") },
      postponeWithin: null,
    });
    expect(summary.next?.occurrence).toMatchObject({
      state: "planned",
      plannedOn: day("2026-12-06"),
      windowStart: day("2026-11-30"),
      windowEnd: day("2026-12-06"),
    });

    for (const date of ["2026-11-30", "2026-12-03", "2026-12-06"]) {
      const view = await world.planDay.execute(date);
      expect(view.items).toEqual([]);
      expect(periodTexts(view)).toEqual([
        "Stretching, 2026-11-30 to 2026-12-06: 0 of 3 times, open",
      ]);
      expect(view.next).toBeNull();
    }
  });

  it("shows a time on the day it was done or declined, and counts it in its period", async () => {
    const world = worldOn("2026-11-30");
    const { plan } = await added(world, STRETCHING);

    moveTo(world, "2026-12-02");
    await actOnTheNextTime(world, plan.id, "done");
    moveTo(world, "2026-12-04");
    await actOnTheNextTime(world, plan.id, "decline");

    const summary = await summaryOf(world, plan.id);
    expect(periodText(summary.period)).toBe(
      "2026-11-30 to 2026-12-06: 1 of 3 times, open",
    );
    expect(summary.period?.period).toMatchObject({ declined: 1, missed: 0 });
    expect(summary.period?.toActOn?.occurrence.state).toBe("planned");
    expect(summary.streak).toEqual({ current: 1, best: 1 });
    expect(itemTexts(await world.planDay.execute("2026-12-02"))).toEqual([
      "Stretching, 2026-11-30 done on 2026-12-02",
    ]);
    expect(
      (await world.planDay.execute("2026-12-04")).items.map((item) => [
        item.occurrence.state,
        item.occurrence.declinedOn,
      ]),
    ).toEqual([["declined", day("2026-12-04")]]);
    for (const date of ["2026-11-30", "2026-12-01", "2026-12-06"]) {
      expect((await world.planDay.execute(date)).items).toEqual([]);
    }
  });

  it("misses the times left on the last day of the period, and opens the next period", async () => {
    const world = worldOn("2026-11-30");
    const { plan } = await added(world, STRETCHING);
    await actOnTheNextTime(world, plan.id, "done");

    moveTo(world, "2026-12-08");

    const lastDay = await world.planDay.execute("2026-12-06");
    expect(lastDay.items.map((item) => item.occurrence.state)).toEqual([
      "missed",
      "missed",
    ]);
    expect(periodTexts(lastDay)).toEqual([
      "Stretching, 2026-11-30 to 2026-12-06: 1 of 3 times, missed",
    ]);
    expect(lastDay.periods[0]?.period.missed).toBe(2);
    expect(lastDay.periods[0]?.toActOn).toBeNull();
    const summary = await summaryOf(world, plan.id);
    expect(periodText(summary.period)).toBe(
      "2026-12-07 to 2026-12-13: 0 of 3 times, open",
    );
    expect(summary.streak).toEqual({ current: 0, best: 1 });
    expect((await world.planDay.execute()).items).toEqual([]);
  });

  it("closes a period as done once every time is done, and as declined when none was", async () => {
    const world = worldOn("2026-11-30");
    const tidy = await added(world, TIDY);
    const other = await added(world, { ...TIDY, name: "Dust the shelves" });

    await actOnTheNextTime(world, tidy.plan.id, "done");
    await actOnTheNextTime(world, other.plan.id, "decline");

    const today = await world.planDay.execute();
    expect(itemTexts(today)).toEqual([
      "Dust the shelves, 2026-11-30 declined",
      "Tidy the room, 2026-11-30 done on 2026-11-30",
    ]);
    expect(periodTexts(today)).toEqual([
      "Tidy the room, 2026-11-30 to 2026-12-06: 1 of 1 times, done",
      "Dust the shelves, 2026-11-30 to 2026-12-06: 0 of 1 times, declined",
    ]);
    expect(today.periods.map((period) => period.toActOn)).toEqual([null, null]);
  });

  it("credits one time for each run of the period in a running plan", async () => {
    const world = worldOn("2026-11-30");
    const { plan } = await added(world, {
      category: "running",
      name: "Runs of the week",
      link: null,
      rhythm: times(3),
      targetKm: null,
      startsOn: null,
    });

    await world.garmin.upsertActivities(
      [
        testActivity(1, day("2026-12-01"), { distanceM: 5000 }),
        testActivity(2, day("2026-12-02"), { distanceM: 6000 }),
      ],
      world.clock.now(),
    );
    moveTo(world, "2026-12-03");
    await world.settle.execute();

    expect(periodText((await summaryOf(world, plan.id)).period)).toBe(
      "2026-11-30 to 2026-12-06: 2 of 3 times, open",
    );
    expect(await storedTexts(world)).toEqual([
      "2026-11-30 done on 2026-12-01 by automatic",
      "2026-12-01 done on 2026-12-02 by automatic",
    ]);
    expect(itemTexts(await world.planDay.execute("2026-12-02"))).toEqual([
      "Runs of the week, 2026-12-01 done on 2026-12-02",
    ]);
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

  it("advances a reading frequency from the pages logged, for the linked book or for every book", async () => {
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
    const every = await added(world, READING);
    const linked = await added(world, {
      ...READING,
      link: { kind: "book", id: second.id },
    });

    await world.learning.books.saveMark(first.id, {
      day: day("2026-12-01"),
      page: 70,
    });
    await world.learning.books.saveMark(second.id, {
      day: day("2026-12-02"),
      page: 45,
    });
    moveTo(world, "2026-12-02");

    const periodOf = async (planId: number) =>
      periodText((await summaryOf(world, planId)).period);
    expect(await periodOf(every.plan.id)).toBe(
      "2026-11-30 to 2026-12-06: 115 of 100 pages, done",
    );
    expect(await periodOf(linked.plan.id)).toBe(
      "2026-11-30 to 2026-12-06: 45 of 100 pages, open",
    );
    expect(linked.linkName).toBe("Dune");
  });

  it("advances a series frequency from the episodes logged", async () => {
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
      rhythm: amountAWeek("episodes", 2),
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
    expect(periodText((await summaryOf(world, plan.id)).period)).toBe(
      "2026-11-30 to 2026-12-06: 2 of 2 episodes, done",
    );
  });
});

describe("previewing a plan", () => {
  const withRhythm = (plan: NewPlan, rhythm: RhythmDraft): PlanDraft => ({
    category: plan.category,
    name: plan.name,
    link: plan.link,
    rhythm,
    targetKm: plan.targetKm,
  });

  it("lists the next five dates of fixed days, from today", async () => {
    const world = worldOn("2026-12-01");
    const preview = (rhythm: RhythmDraft) =>
      world.manage.preview(withRhythm(PLANTS_ON_TUESDAY, rhythm), null);

    expect(await preview(fixedDays([2, 4]))).toEqual({
      dates: [
        day("2026-12-01"),
        day("2026-12-03"),
        day("2026-12-08"),
        day("2026-12-10"),
        day("2026-12-15"),
      ],
      periods: [],
    });
    expect(
      previewedDates(await preview(fixedDays([2], { everyWeeks: 2 }))),
    ).toEqual([
      "2026-12-01",
      "2026-12-15",
      "2026-12-29",
      "2027-01-12",
      "2027-01-26",
    ]);
    expect(previewedDates(await preview(fixedDays([1])))).toEqual([
      "2026-12-07",
      "2026-12-14",
      "2026-12-21",
      "2026-12-28",
      "2027-01-04",
    ]);
  });

  it("stops the dates of fixed days at their end date", async () => {
    const world = worldOn("2026-12-01");

    expect(
      previewedDates(
        await world.manage.preview(
          withRhythm(
            PLANTS_ON_TUESDAY,
            fixedDays([2], { endsOn: "2026-12-15" }),
          ),
          null,
        ),
      ),
    ).toEqual(["2026-12-01", "2026-12-08", "2026-12-15"]);
  });

  it("lists the next five periods of a frequency, the first one in proportion to the days left", async () => {
    const world = worldOn("2026-12-03");
    const preview = (plan: NewPlan, rhythm: RhythmDraft) =>
      world.manage.preview(withRhythm(plan, rhythm), null);

    const threeTimes = await preview(STRETCHING, times(3));
    expect(threeTimes.dates).toEqual([]);
    expect(previewedPeriods(threeTimes)).toEqual([
      "2026-12-03 to 2026-12-06: 2",
      "2026-12-07 to 2026-12-13: 3",
      "2026-12-14 to 2026-12-20: 3",
      "2026-12-21 to 2026-12-27: 3",
      "2026-12-28 to 2027-01-03: 3",
    ]);
    expect(
      previewedPeriods(await preview(READING, amountAWeek("pages", 100))),
    ).toEqual([
      "2026-12-03 to 2026-12-06: 58",
      "2026-12-07 to 2026-12-13: 100",
      "2026-12-14 to 2026-12-20: 100",
      "2026-12-21 to 2026-12-27: 100",
      "2026-12-28 to 2027-01-03: 100",
    ]);
    expect(previewedPeriods(await preview(TIDY, times(1, "week", 2)))).toEqual([
      "2026-12-03 to 2026-12-13: 1",
      "2026-12-14 to 2026-12-27: 1",
      "2026-12-28 to 2027-01-10: 1",
      "2027-01-11 to 2027-01-24: 1",
      "2027-01-25 to 2027-02-07: 1",
    ]);
  });

  it("counts a month as its own days, and asks for the whole amount from its first day", async () => {
    const world = worldOn("2026-12-20");
    const preview = () =>
      world.manage.preview(withRhythm(TIDY, times(4, "month")), null);

    expect(previewedPeriods(await preview())).toEqual([
      "2026-12-20 to 2026-12-31: 2",
      "2027-01-01 to 2027-01-31: 4",
      "2027-02-01 to 2027-02-28: 4",
      "2027-03-01 to 2027-03-31: 4",
      "2027-04-01 to 2027-04-30: 4",
    ]);

    moveTo(world, "2027-01-01");
    expect(previewedPeriods(await preview())[0]).toBe(
      "2027-01-01 to 2027-01-31: 4",
    );
    moveTo(world, "2027-01-31");
    expect(previewedPeriods(await preview())[0]).toBe(
      "2027-01-31 to 2027-01-31: 1",
    );
  });

  it("keeps the count and the rows of an edited plan whose dates are unchanged, so a day already done is not listed", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, PLANTS_ON_TUESDAY);
    await world.act.execute(plan.id, "2026-12-01", {
      action: "done",
      doneOn: null,
      to: null,
    });
    const renamed: PlanDraft = {
      ...withRhythm(
        PLANTS_ON_TUESDAY,
        fixedDays([2], { startTime: "08:00", endsOn: "2027-06-30" }),
      ),
      name: "Water every plant",
    };

    expect(
      previewedDates(await world.manage.preview(renamed, plan.id)),
    ).toEqual([
      "2026-12-08",
      "2026-12-15",
      "2026-12-22",
      "2026-12-29",
      "2027-01-05",
    ]);
    expect(previewedDates(await world.manage.preview(renamed, null))[0]).toBe(
      "2026-12-01",
    );
    expect(await storedTexts(world)).toEqual([
      "2026-12-01 done on 2026-12-01 by manual",
    ]);
    expect((await world.plans.find(plan.id))?.name).toBe("Water the plants");
  });

  it("keeps the weeks of an edited plan that comes back every two weeks, and counts changed dates from today", async () => {
    const world = worldOn("2026-12-01");
    const everyTwoWeeks = fixedDays([2], { everyWeeks: 2 });
    const { plan } = await added(world, {
      ...PLANTS_ON_TUESDAY,
      rhythm: everyTwoWeeks,
    });
    moveTo(world, "2026-12-08");
    const preview = (rhythm: RhythmDraft, planId: number | null) =>
      world.manage.preview(withRhythm(PLANTS_ON_TUESDAY, rhythm), planId);

    expect(previewedDates(await preview(everyTwoWeeks, plan.id))).toEqual([
      "2026-12-15",
      "2026-12-29",
      "2027-01-12",
      "2027-01-26",
      "2027-02-09",
    ]);
    expect(previewedDates(await preview(everyTwoWeeks, null))).toEqual([
      "2026-12-08",
      "2026-12-22",
      "2027-01-05",
      "2027-01-19",
      "2027-02-02",
    ]);
    expect(
      previewedDates(
        await preview(fixedDays([2, 4], { everyWeeks: 2 }), plan.id),
      ),
    ).toEqual([
      "2026-12-08",
      "2026-12-10",
      "2026-12-22",
      "2026-12-24",
      "2027-01-05",
    ]);
  });

  it("keeps the period under way of an edited frequency, and prorates it again once its amount changes", async () => {
    const world = worldOn("2026-11-30");
    const { plan } = await added(world, STRETCHING);
    await actOnTheNextTime(world, plan.id, "done");
    moveTo(world, "2026-12-03");
    const firstPeriod = async (rhythm: RhythmDraft, planId: number | null) =>
      previewedPeriods(
        await world.manage.preview(withRhythm(STRETCHING, rhythm), planId),
      )[0];

    expect(await firstPeriod(times(3), plan.id)).toBe(
      "2026-11-30 to 2026-12-06: 3",
    );
    expect(await firstPeriod(times(3), null)).toBe(
      "2026-12-03 to 2026-12-06: 2",
    );
    expect(await firstPeriod(times(5), plan.id)).toBe(
      "2026-12-03 to 2026-12-06: 3",
    );
  });

  it("refuses an invalid draft and stores nothing", async () => {
    const world = worldOn("2026-12-01");

    expect(
      await refusal(world.manage.preview({ ...TIDY, name: " " }, null)),
    ).toEqual(["name"]);
    expect(
      await refusal(
        world.manage.preview(
          withRhythm(PLANTS_ON_TUESDAY, fixedDays([])),
          null,
        ),
      ),
    ).toEqual(["rhythm.weekdays"]);
    expect(
      await refusal(world.manage.preview(withRhythm(TIDY, times(8)), null)),
    ).toEqual(["rhythm.amount"]);

    await world.manage.preview(TIDY, null);
    expect(await world.plans.list()).toEqual([]);
    expect(await storedTexts(world)).toEqual([]);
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
    rhythm: fixedDays([4], { startTime: "19:00", endTime: "20:00" }),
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
      rhythm: fixedDays([2], { startTime: "18:00", endTime: "19:00" }),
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

  it("keeps a postponed occurrence when only the times or the end date change, and forgets it once the dates change", async () => {
    const world = worldOn("2026-12-01");
    const { plan } = await added(world, GYM_ON_TUESDAY);
    await world.act.execute(plan.id, "2026-12-01", {
      action: "postpone",
      doneOn: null,
      to: "2026-12-03",
    });
    moveTo(world, "2026-12-02");

    const ending = await world.manage.update(plan.id, {
      ...GYM_ON_TUESDAY,
      rhythm: fixedDays([2], {
        startTime: "18:00",
        endTime: "19:00",
        endsOn: "2027-03-30",
      }),
    });
    expect(ending && formatCalendarDate(ending.plan.activeFrom)).toBe(
      "2026-12-01",
    );
    expect(ending && nextText(ending)).toBe("2026-12-01 postponed");
    expect(await storedTexts(world)).toEqual([
      "2026-12-01 postponed by manual",
    ]);

    const moved = await world.manage.update(plan.id, toThursday);
    expect(moved && formatCalendarDate(moved.plan.activeFrom)).toBe(
      "2026-12-02",
    );
    expect(moved && nextText(moved)).toBe("2026-12-03 planned");
    expect(await storedTexts(world)).toEqual([]);
  });

  it("counts a frequency from today once its amount changes, and not when only its name does", async () => {
    const world = worldOn("2026-11-30");
    const { plan } = await added(world, STRETCHING);
    await actOnTheNextTime(world, plan.id, "done");
    moveTo(world, "2026-12-03");

    const renamed = await world.manage.update(plan.id, {
      ...STRETCHING,
      name: "Morning stretching",
    });
    expect(renamed && formatCalendarDate(renamed.plan.activeFrom)).toBe(
      "2026-11-30",
    );
    expect(periodText(renamed?.period ?? null)).toBe(
      "2026-11-30 to 2026-12-06: 1 of 3 times, open",
    );

    const fiveTimes = await world.manage.update(plan.id, {
      ...STRETCHING,
      rhythm: times(5),
    });
    expect(fiveTimes && formatCalendarDate(fiveTimes.plan.activeFrom)).toBe(
      "2026-12-03",
    );
    expect(await storedTexts(world)).toEqual([
      "2026-11-30 done on 2026-11-30 by manual",
    ]);
  });

  it("refuses to change the category, to end before today and to edit an archived plan", async () => {
    const { world, planId } = await gymWithHistory();

    expect(
      await refusal(world.manage.update(planId, { ...TIDY, name: "Gym" })),
    ).toEqual(["category"]);
    expect(
      await refusal(
        world.manage.update(planId, {
          ...GYM_ON_TUESDAY,
          rhythm: fixedDays([2], { endsOn: "2026-12-09" }),
        }),
      ),
    ).toEqual(["rhythm.endsOn"]);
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
      periods: [],
      next: null,
    });

    await added(world, GYM_ON_TUESDAY);
    const view = await world.planDay.execute();
    expect(view.hasPlans).toBe(true);
    expect(view.items).toEqual([]);
    expect(view.periods).toEqual([]);
    expect(view.next && told(view.next.occurrence)).toBe("2026-12-08 planned");
  });

  it("lists what is planned today by its hour, then what has no hour, with their actions", async () => {
    const world = worldOn("2026-12-08");
    await added(world, PLANTS_ON_TUESDAY);
    await added(world, GYM_ON_TUESDAY);

    const view = await world.planDay.execute();

    expect(itemTexts(view)).toEqual([
      "Gym, 2026-12-08 planned",
      "Water the plants, 2026-12-08 planned",
    ]);
    expect(view.items.map((item) => item.limits.actions)).toEqual([
      ["done", "decline", "postpone"],
      ["done", "decline", "postpone"],
    ]);
  });

  it("shows a past day as it was", async () => {
    const world = worldOn("2026-12-01");
    await added(world, PLANTS_ON_TUESDAY);
    moveTo(world, "2026-12-08");

    const view = await world.planDay.execute("2026-12-01");

    expect(view.items.map((item) => told(item.occurrence))).toEqual([
      "2026-12-01 missed",
    ]);
    expect(formatCalendarDate(view.today)).toBe("2026-12-08");
  });

  it("gives the periods that contain the day, and neither an open time nor a period result among the items", async () => {
    const world = worldOn("2026-11-30");
    const tidy = await added(world, TIDY);
    await added(world, READING);
    await added(world, GYM_ON_TUESDAY);

    const tuesday = await world.planDay.execute("2026-12-01");
    expect(itemTexts(tuesday)).toEqual(["Gym, 2026-12-01 planned"]);
    expect(periodTexts(tuesday)).toEqual([
      "Tidy the room, 2026-11-30 to 2026-12-06: 0 of 1 times, open",
      "Read, 2026-11-30 to 2026-12-06: 0 of 100 pages, open",
    ]);
    expect(
      tuesday.periods.map(
        (period) =>
          period.toActOn && formatCalendarDate(period.toActOn.occurrence.dueOn),
      ),
    ).toEqual(["2026-11-30", "2026-12-06"]);

    const sunday = await world.planDay.execute("2026-12-06");
    expect(sunday.items).toEqual([]);
    expect(periodTexts(sunday)).toEqual(periodTexts(tuesday));

    expect(periodTexts(await world.planDay.execute("2026-12-09"))).toEqual([
      "Tidy the room, 2026-12-07 to 2026-12-13: 0 of 1 times, open",
      "Read, 2026-12-07 to 2026-12-13: 0 of 100 pages, open",
    ]);

    await world.manage.setStatus(tidy.plan.id, "archived");
    expect(periodTexts(await world.planDay.execute("2026-12-01"))).toEqual([
      "Read, 2026-11-30 to 2026-12-06: 0 of 100 pages, open",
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

  it("counts each time of a frequency, and gives the periods of the plan", async () => {
    const world = worldOn("2026-11-30");
    const { plan } = await added(world, STRETCHING);
    await actOnTheNextTime(world, plan.id, "done");
    await actOnTheNextTime(world, plan.id, "decline");
    moveTo(world, "2026-12-09");

    const view = await world.statistics.execute();

    expect(view.overall.counts).toEqual({
      done: 1,
      declined: 1,
      missed: 1,
      postponed: 0,
    });
    expect(
      view.plans[0]?.figures.periods.map((period) => [
        formatCalendarDate(period.periodStart),
        formatCalendarDate(period.periodEnd),
        period.amount,
        period.target,
        period.state,
      ]),
    ).toEqual([
      ["2026-11-30", "2026-12-06", 1, 3, "missed"],
      ["2026-12-07", "2026-12-13", 0, 3, "planned"],
    ]);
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
