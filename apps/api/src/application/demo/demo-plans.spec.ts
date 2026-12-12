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
import {
  type PlanOccurrence,
  byDueDate,
  isOneTimeOfAPeriod,
  wasPostponed,
} from "../../domain/plans/occurrence.js";
import { nextOpenOccurrence } from "../../domain/plans/occurrence-actions.js";
import { periodOn } from "../../domain/plans/plan-periods.js";
import type { PlanRhythm } from "../../domain/plans/plan-rhythm.js";
import { GetPlanDay } from "../plans/get-plan-day.js";
import { GetPlanStatistics } from "../plans/get-plan-statistics.js";
import { PlanTimelines } from "../plans/plan-timelines.js";
import { type DemoPlan, generateDemoPlans } from "./demo-plans.js";

const SATURDAY = unsafeCalendarDate(2026, 11, 28);
const NOON = new Date("2026-11-28T11:00:00Z");

function rhythmText(rhythm: PlanRhythm): string {
  if (rhythm.kind === "weekdays") {
    return `on the weekdays ${rhythm.weekdays.join(", ")}`;
  }
  const every =
    rhythm.period === "month"
      ? "a month"
      : rhythm.everyWeeks === 1
        ? "a week"
        : `every ${String(rhythm.everyWeeks)} weeks`;
  return `${String(rhythm.amount)} ${rhythm.unit} ${every}`;
}

function planNamed(plans: readonly DemoPlan[], name: string): DemoPlan {
  const plan = plans.find((candidate) => candidate.details.name === name);
  if (plan === undefined) {
    throw new Error(`The demo has no plan named ${name}`);
  }
  return plan;
}

function inOrder(plan: DemoPlan): readonly PlanOccurrence[] {
  return [...plan.occurrences].sort(byDueDate);
}

describe("generateDemoPlans", () => {
  const plans = generateDemoPlans(SATURDAY, "The Office");
  const historyOf = (name: string) => inOrder(planNamed(plans, name)).map(told);

  it("gives the same plans for the same day", () => {
    expect(generateDemoPlans(SATURDAY, "The Office")).toEqual(plans);
  });

  it("holds four home frequencies, the plants on fixed days, a gym plan, a run and two frequencies counted in amounts", () => {
    expect(
      plans.map((plan) => [
        plan.details.category,
        plan.details.name,
        rhythmText(plan.details.rhythm),
        plan.linkName,
      ]),
    ).toEqual([
      ["home", "Tidy the room", "1 times a week", null],
      ["home", "Vacuum", "1 times every 2 weeks", null],
      ["home", "Clean", "1 times every 2 weeks", null],
      ["home", "Change the sheets", "1 times a month", null],
      ["home", "Water the plants", "on the weekdays 6", null],
      ["gym", "Home routine", "on the weekdays 1, 3, 5", "Home routine"],
      ["running", "Long run", "on the weekdays 7", null],
      ["reading", "Weekly reading", "100 pages a week", null],
      ["series", "Weekly episodes", "5 episodes a week", "The Office"],
    ]);
  });

  it("starts the home tasks 84, 80, 77 and 84 days ago and the plants four weeks ago", () => {
    expect(
      plans
        .filter((plan) => plan.details.category === "home")
        .map((plan) => formatCalendarDate(plan.activeFrom)),
    ).toEqual([
      "2026-09-05",
      "2026-09-09",
      "2026-09-12",
      "2026-09-05",
      "2026-10-31",
    ]);
  });

  it("waters the plants on the weekday of today, whatever the day", () => {
    const monday = unsafeCalendarDate(2026, 11, 30);

    expect(
      rhythmText(
        planNamed(generateDemoPlans(monday, "The Office"), "Water the plants")
          .details.rhythm,
      ),
    ).toBe("on the weekdays 1");
  });

  it("gives the weekly task one time a week: done or declined in the weeks of its steps, missed in the others", () => {
    expect(historyOf("Tidy the room")).toEqual([
      "2026-09-05 done on 2026-09-05",
      "2026-09-07 missed",
      "2026-09-14 done on 2026-09-16",
      "2026-09-21 done on 2026-09-25",
      "2026-09-28 missed",
      "2026-10-05 done on 2026-10-07",
      "2026-10-12 declined",
      "2026-10-19 missed",
      "2026-10-26 done on 2026-10-28",
      "2026-11-02 done on 2026-11-08",
      "2026-11-09 missed",
      "2026-11-16 done on 2026-11-18",
    ]);
    expect(
      inOrder(planNamed(plans, "Tidy the room")).find(
        (occurrence) => occurrence.state === "declined",
      )?.declinedOn,
    ).toEqual(unsafeCalendarDate(2026, 10, 17));
  });

  it("gives the tasks of every two weeks one time per fortnight, with a missed and a declined one", () => {
    expect(historyOf("Vacuum")).toEqual([
      "2026-09-09 done on 2026-09-09",
      "2026-09-21 done on 2026-09-27",
      "2026-10-05 done on 2026-10-13",
      "2026-10-19 missed",
      "2026-11-02 done on 2026-11-06",
    ]);
    expect(historyOf("Clean")).toEqual([
      "2026-09-12 done on 2026-09-12",
      "2026-09-21 done on 2026-09-26",
      "2026-10-05 done on 2026-10-12",
      "2026-10-19 done on 2026-10-25",
      "2026-11-02 declined",
      "2026-11-16 done on 2026-11-22",
    ]);
  });

  it("changes the sheets on the second day of each full month, and misses the month the plan started in", () => {
    expect(historyOf("Change the sheets")).toEqual([
      "2026-09-05 missed",
      "2026-10-01 done on 2026-10-02",
      "2026-11-01 done on 2026-11-02",
    ]);
  });

  it("keeps every time of a home frequency inside its period, the missed ones ending before today", () => {
    const frequencies = plans.filter(
      (plan) =>
        plan.details.category === "home" &&
        plan.details.rhythm.kind === "frequency",
    );

    expect(frequencies).toHaveLength(4);
    for (const plan of frequencies) {
      for (const occurrence of plan.occurrences) {
        const settled = occurrence.doneOn ?? occurrence.declinedOn;
        expect(isOneTimeOfAPeriod(occurrence)).toBe(true);
        expect(occurrence.plannedOn).toEqual(occurrence.windowEnd);
        expect(
          settled === null ||
            (formatCalendarDate(settled) >=
              formatCalendarDate(occurrence.windowStart) &&
              formatCalendarDate(settled) <=
                formatCalendarDate(occurrence.windowEnd)),
        ).toBe(true);
        expect(
          occurrence.state !== "missed" ||
            formatCalendarDate(occurrence.windowEnd) <
              formatCalendarDate(SATURDAY),
        ).toBe(true);
      }
    }
  });

  it("gives the plants a decline, and an occurrence postponed by a day then done", () => {
    const plants = inOrder(planNamed(plans, "Water the plants"));

    expect(plants.map(told)).toEqual([
      "2026-10-31 done on 2026-10-31",
      "2026-11-07 done on 2026-11-07",
      "2026-11-14 declined",
      "2026-11-21 done on 2026-11-22",
    ]);
    expect(plants.map(wasPostponed)).toEqual([false, false, false, true]);
    expect(plants.at(-1)?.plannedOn).toEqual(unsafeCalendarDate(2026, 11, 22));
  });

  it("never writes anything after today, and leaves the plans that follow the data without rows", () => {
    for (const plan of plans) {
      for (const occurrence of plan.occurrences) {
        expect(
          occurrence.doneOn === null ||
            formatCalendarDate(occurrence.doneOn) <=
              formatCalendarDate(SATURDAY),
        ).toBe(true);
        expect(occurrence.state).not.toBe("planned");
        expect(occurrence.state).not.toBe("postponed");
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

  it("link the gym plan to its routine and the series frequency to its series", async () => {
    const { stores } = await seeded();
    const plans = await stores.plans.list();
    const routine = (await stores.gym.listRoutines()).find(
      (candidate) => candidate.name === "Home routine",
    );
    const [series] = await stores.learning.series.list();

    expect(plans).toHaveLength(9);
    expect(plans.find((plan) => plan.category === "gym")?.link).toEqual({
      kind: "routine",
      id: routine?.id,
    });
    expect(plans.find((plan) => plan.category === "series")?.link).toEqual({
      kind: "series",
      id: series?.id,
    });
  });

  it("show the plants to water today, and report every frequency through the period that holds today", async () => {
    const { clock, timelines } = await seeded();
    const view = await new GetPlanDay(timelines, clock).execute();

    expect(
      view.items.map((item) => [
        item.occurrence.snapshot.title,
        told(item.occurrence),
      ]),
    ).toEqual([["Water the plants", "2026-11-28 planned"]]);
    expect(
      view.periods.map(({ period }) => [
        period.title,
        formatCalendarDate(period.from),
        formatCalendarDate(period.to),
        period.target,
      ]),
    ).toEqual([
      ["Tidy the room", "2026-11-23", "2026-11-29", 1],
      ["Vacuum", "2026-11-16", "2026-11-29", 1],
      ["Clean", "2026-11-16", "2026-11-29", 1],
      ["Change the sheets", "2026-11-01", "2026-11-30", 1],
      ["Weekly reading", "2026-11-23", "2026-11-29", 100],
      ["Weekly episodes", "2026-11-23", "2026-11-29", 5],
    ]);
    expect(
      view.periods
        .slice(0, 4)
        .map(({ period, toActOn }) => [
          period.amount,
          period.standing,
          toActOn?.occurrence.state ?? null,
        ]),
    ).toEqual([
      [0, "open", "planned"],
      [0, "open", "planned"],
      [1, "done", null],
      [1, "done", null],
    ]);
  });

  it("show a time on the day it was done, and a missed one on the last day of its period", async () => {
    const { clock, timelines } = await seeded();
    const planDay = new GetPlanDay(timelines, clock);
    const homeItemsOn = async (date: string) =>
      (await planDay.execute(date)).items
        .filter((item) => item.plan.category === "home")
        .map((item) => [item.occurrence.snapshot.title, item.occurrence.state]);

    expect(await homeItemsOn("2026-11-22")).toEqual([
      ["Clean", "done"],
      ["Water the plants", "done"],
    ]);
    expect(await homeItemsOn("2026-11-15")).toEqual([
      ["Tidy the room", "missed"],
    ]);
    expect(await homeItemsOn("2026-11-08")).toEqual([
      ["Clean", "declined"],
      ["Tidy the room", "done"],
    ]);
    expect(await homeItemsOn("2026-11-21")).toEqual([]);
  });

  it("validate the gym and running plans and advance the frequencies from the demo data", async () => {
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
    expect(vacuum && periodOn(vacuum, SATURDAY)?.standing).toBe("open");
    expect(vacuum && nextOpenOccurrence(vacuum.timeline)?.state).toBe(
      "planned",
    );
  });

  it("give statistics with done, declined, missed and postponed occurrences", async () => {
    const { clock, timelines } = await seeded();
    const { overall, plans } = await new GetPlanStatistics(
      timelines,
      clock,
    ).execute();
    const countsOf = (name: string) =>
      plans.find(({ plan }) => plan.name === name)?.figures.counts;

    expect(overall.counts.done).toBeGreaterThan(40);
    expect(overall.counts.declined).toBe(3);
    expect(overall.counts.missed).toBeGreaterThan(5);
    expect(overall.counts.postponed).toBe(1);
    expect(overall.weeks).toHaveLength(12);
    expect(countsOf("Tidy the room")).toEqual({
      done: 6,
      declined: 1,
      missed: 4,
      postponed: 0,
    });
    expect(countsOf("Water the plants")).toEqual({
      done: 3,
      declined: 1,
      missed: 0,
      postponed: 1,
    });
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
