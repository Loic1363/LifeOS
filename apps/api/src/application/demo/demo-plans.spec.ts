import { describe, expect, it } from "vitest";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { demoStores } from "../../../test/demo-stores.js";
import { told } from "../../../test/plan-samples.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { overdueSince } from "../../domain/plans/plan-day.js";
import { nextOpenOccurrence } from "../../domain/plans/occurrence-actions.js";
import { GetPlanDay } from "../plans/get-plan-day.js";
import { GetPlanStatistics } from "../plans/get-plan-statistics.js";
import { PlanTimelines } from "../plans/plan-timelines.js";
import { generateDemoPlans } from "./demo-plans.js";

const SATURDAY = unsafeCalendarDate(2026, 11, 28);
const NOON = new Date("2026-11-28T11:00:00Z");

describe("generateDemoPlans", () => {
  const plans = generateDemoPlans(SATURDAY, "The Office");

  it("gives the same plans for the same day", () => {
    expect(generateDemoPlans(SATURDAY, "The Office")).toEqual(plans);
  });

  it("holds the four home tasks, a gym plan, a run and two period goals", () => {
    expect(
      plans.map((plan) => [
        plan.details.category,
        plan.details.name,
        plan.details.rhythm.kind,
        plan.linkName,
      ]),
    ).toEqual([
      ["home", "Tidy the room", "interval", null],
      ["home", "Vacuum", "interval", null],
      ["home", "Clean", "interval", null],
      ["home", "Change the sheets", "monthly", null],
      ["gym", "Home routine", "weekdays", "Home routine"],
      ["running", "Long run", "weekdays", null],
      ["reading", "Weekly reading", "goal", null],
      ["series", "Weekly episodes", "goal", "The Office"],
    ]);
  });

  it("gives the home tasks a history with every outcome", () => {
    const states = (name: string) =>
      plans
        .find((plan) => plan.details.name === name)
        ?.occurrences.map((occurrence) => occurrence.state);

    expect(states("Tidy the room")).toEqual([
      "done",
      "done",
      "done",
      "done",
      "declined",
      "done",
      "done",
      "done",
    ]);
    expect(states("Vacuum")).toEqual([
      "done",
      "done",
      "done",
      "missed",
      "done",
      "missed",
    ]);
    expect(states("Clean")).toEqual([
      "done",
      "done",
      "done",
      "done",
      "declined",
      "done",
    ]);
    expect(
      plans
        .find((plan) => plan.details.name === "Clean")
        ?.occurrences.filter(
          (occurrence) =>
            formatCalendarDate(occurrence.plannedOn) !==
            formatCalendarDate(occurrence.dueOn),
        ),
    ).toHaveLength(1);
    expect(states("Change the sheets")).toEqual(["done", "done"]);
  });

  it("never writes anything after today, and leaves the plans that follow the data without rows", () => {
    for (const plan of plans) {
      for (const occurrence of plan.occurrences) {
        expect(
          occurrence.doneOn === null ||
            formatCalendarDate(occurrence.doneOn) <=
              formatCalendarDate(SATURDAY),
        ).toBe(true);
      }
    }
    expect(
      plans
        .filter((plan) => plan.details.category !== "home")
        .flatMap((plan) => plan.occurrences),
    ).toEqual([]);
  });
});

describe("the demo plans once seeded", () => {
  async function seeded() {
    const clock = new FixedClock(NOON);
    const stores = await demoStores(SATURDAY, clock);
    const timelines = new PlanTimelines(stores.plans, {
      gym: stores.gym,
      garminRecords: stores.garminRecords,
      series: stores.learning.series,
      books: stores.learning.books,
    });
    return { clock, stores, timelines };
  }

  it("link the gym plan to its routine and the series goal to its series", async () => {
    const { stores } = await seeded();
    const plans = await stores.plans.list();
    const routine = (await stores.gym.listRoutines()).find(
      (candidate) => candidate.name === "Home routine",
    );
    const [series] = await stores.learning.series.list();

    expect(plans).toHaveLength(8);
    expect(plans.find((plan) => plan.category === "gym")?.link).toEqual({
      kind: "routine",
      id: routine?.id,
    });
    expect(plans.find((plan) => plan.category === "series")?.link).toEqual({
      kind: "series",
      id: series?.id,
    });
  });

  it("show a task due today and an overdue one", async () => {
    const { clock, timelines } = await seeded();
    const view = await new GetPlanDay(timelines, clock).execute();

    expect(
      view.items.map((item) => [
        item.occurrence.snapshot.title,
        told(item.occurrence),
        item.overdueSince && formatCalendarDate(item.overdueSince),
      ]),
    ).toEqual([
      ["Vacuum", "2026-12-10 planned", "2026-11-27"],
      ["Tidy the room", "2026-11-28 planned", null],
    ]);
  });

  it("validate the gym and running plans and advance the goals from the demo data", async () => {
    const { timelines } = await seeded();
    const loaded = await timelines.load(SATURDAY, addDays(SATURDAY, 62));
    const stateCounts = (category: string) => {
      const state = loaded.states.find(
        ({ plan }) => plan.category === category,
      );
      const counts = { done: 0, missed: 0 };
      for (const occurrence of state?.timeline ?? []) {
        if (occurrence.state === "done" || occurrence.state === "missed") {
          counts[occurrence.state] += 1;
        }
      }
      return counts;
    };

    expect(stateCounts("gym").done).toBeGreaterThan(20);
    expect(stateCounts("gym").missed).toBeGreaterThan(0);
    expect(stateCounts("running").done).toBeGreaterThan(0);
    expect(
      stateCounts("reading").done + stateCounts("reading").missed,
    ).toBeGreaterThanOrEqual(5);
    expect(
      stateCounts("series").done + stateCounts("series").missed,
    ).toBeGreaterThanOrEqual(5);
    const vacuum = loaded.states.find(({ plan }) => plan.name === "Vacuum");
    expect(vacuum && overdueSince(vacuum, SATURDAY)).toEqual(
      unsafeCalendarDate(2026, 11, 27),
    );
    expect(vacuum && nextOpenOccurrence(vacuum.timeline)?.state).toBe(
      "planned",
    );
  });

  it("give statistics with done, declined, missed and postponed occurrences", async () => {
    const { clock, timelines } = await seeded();
    const { overall } = await new GetPlanStatistics(timelines, clock).execute();

    expect(overall.counts.done).toBeGreaterThan(40);
    expect(overall.counts.declined).toBe(2);
    expect(overall.counts.missed).toBeGreaterThan(2);
    expect(overall.counts.postponed).toBe(1);
    expect(overall.weeks).toHaveLength(12);
  });
});

describe("the fakes this spec relies on", () => {
  it("start empty", async () => {
    expect(await new FakePlanRepository().list()).toEqual([]);
    expect(await new FakeGymRepository().listRoutines()).toEqual([]);
    expect(createFakeLearningStore()).toBeDefined();
    expect(new FakeGarminRecordRepository()).toBeDefined();
  });
});
