import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  HUNDRED_PAGES_A_WEEK,
  ONCE_A_MONTH,
  ONCE_EVERY_TWO_WEEKS,
  TUESDAY_EVENING,
  day,
  onWeekdays,
  samplePlan,
  storedOccurrence,
  told,
} from "../../../test/plan-samples.js";
import type { PlanDetails } from "../../domain/plans/plan.js";
import { PrismaGymRepository } from "./prisma-gym-repository.js";
import { PrismaPlanRepository } from "./prisma-plan-repository.js";

const prisma = createTestPrismaClient();
const plans = new PrismaPlanRepository(prisma);
const gym = new PrismaGymRepository(prisma);

const TIDY: PlanDetails = {
  category: "home",
  name: "Tidy the room",
  link: null,
  rhythm: ONCE_EVERY_TWO_WEEKS,
  targetKm: null,
};

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("PrismaPlanRepository", () => {
  it("stores a plan of each shape and reads it back", async () => {
    const routine = await gym.addRoutine({
      name: "Home routine",
      restSeconds: 60,
      exercises: [],
    });
    const drafts: readonly PlanDetails[] = [
      TIDY,
      {
        category: "gym",
        name: "Gym",
        link: { kind: "routine", id: routine.id },
        rhythm: { ...TUESDAY_EVENING, weekdays: [2, 4] },
        targetKm: null,
      },
      { ...TIDY, name: "Change the sheets", rhythm: ONCE_A_MONTH },
      {
        category: "other",
        name: "Bins",
        link: null,
        rhythm: onWeekdays([1], {
          everyWeeks: 2,
          endsOn: day("2027-03-01"),
        }),
        targetKm: null,
      },
      {
        category: "reading",
        name: "Read",
        link: null,
        rhythm: HUNDRED_PAGES_A_WEEK,
        targetKm: null,
      },
      {
        category: "running",
        name: "Long run",
        link: null,
        rhythm: onWeekdays([6]),
        targetKm: 8.5,
      },
      {
        category: "running",
        name: "Distance",
        link: null,
        rhythm: {
          kind: "frequency",
          period: "month",
          everyWeeks: 1,
          unit: "kilometres",
          amount: 80.5,
        },
        targetKm: null,
      },
    ];

    for (const draft of drafts) {
      await plans.add(draft, day("2026-12-01"));
    }

    expect(await plans.list()).toEqual(
      drafts.map((draft, index) => ({
        id: index + 1,
        ...draft,
        activeFrom: day("2026-12-01"),
        pausedOn: null,
        archivedOn: null,
      })),
    );
    expect(await plans.find(2)).toMatchObject({ name: "Gym" });
    expect(await plans.find(99)).toBeNull();
  });

  it("replaces the details of a plan, clearing the fields of its former shape", async () => {
    const plan = await plans.add(TIDY, day("2026-12-01"));

    const updated = await plans.update(plan.id, {
      ...TIDY,
      name: "Tidy",
      rhythm: TUESDAY_EVENING,
    });

    expect(updated).toMatchObject({ name: "Tidy", rhythm: TUESDAY_EVENING });
    expect(
      await prisma.plan.findUnique({ where: { id: plan.id } }),
    ).toMatchObject({
      rhythmKind: "weekdays",
      weekdays: [2],
      everyWeeks: 1,
      goalPeriod: null,
      goalUnit: null,
      goalAmount: null,
    });
    expect(await plans.update(99, TIDY)).toBeNull();
  });

  it("stores when a plan counts from, was paused and was archived", async () => {
    const plan = await plans.add(TIDY, day("2026-12-01"));

    const changed = await plans.setLifetime(plan.id, {
      activeFrom: day("2026-12-10"),
      pausedOn: day("2026-12-12"),
      archivedOn: day("2026-12-20"),
    });

    expect(changed).toMatchObject({
      activeFrom: day("2026-12-10"),
      pausedOn: day("2026-12-12"),
      archivedOn: day("2026-12-20"),
    });
    expect(await plans.setLifetime(99, plan)).toBeNull();
  });

  it("stores occurrences with their snapshot, replaces one by its due date and removes some", async () => {
    const plan = await plans.add(
      { ...TIDY, category: "running", targetKm: 8, rhythm: TUESDAY_EVENING },
      day("2026-12-01"),
    );
    const reading = await plans.add(
      {
        category: "reading",
        name: "Read",
        link: null,
        rhythm: HUNDRED_PAGES_A_WEEK,
        targetKm: null,
      },
      day("2026-11-30"),
    );
    const stored = [
      storedOccurrence(plan, {
        dueOn: "2026-12-01",
        state: "postponed",
        plannedOn: "2026-12-03",
        windowStart: "2026-12-01",
      }),
      storedOccurrence(plan, {
        dueOn: "2026-12-08",
        state: "missed",
        resolvedBy: "automatic",
      }),
      storedOccurrence(reading, {
        dueOn: "2026-12-06",
        state: "done",
        doneOn: "2026-12-03",
        windowStart: "2026-11-30",
        resolvedBy: "automatic",
        amount: 110.5,
      }),
    ];

    await plans.saveOccurrences(stored);
    expect(await plans.listOccurrences()).toEqual(stored);

    await plans.saveOccurrences([
      storedOccurrence(plan, {
        dueOn: "2026-12-01",
        state: "done",
        plannedOn: "2026-12-03",
        windowStart: "2026-12-01",
        doneOn: "2026-12-03",
      }),
    ]);
    expect((await plans.listOccurrences()).map(told)).toEqual([
      "2026-12-01 done on 2026-12-03",
      "2026-12-08 missed",
      "2026-12-06 done on 2026-12-03",
    ]);

    await plans.removeOccurrences(plan.id, [
      day("2026-12-08"),
      day("2026-12-06"),
    ]);
    expect((await plans.listOccurrences()).map(told)).toEqual([
      "2026-12-01 done on 2026-12-03",
      "2026-12-06 done on 2026-12-03",
    ]);
  });

  it("stores the day an occurrence was declined, and forgets it with the decline", async () => {
    const plan = await plans.add(TIDY, day("2026-12-01"));
    const declined = storedOccurrence(plan, {
      dueOn: "2026-12-11",
      state: "declined",
      declinedOn: "2026-12-07",
    });

    await plans.saveOccurrences([declined]);
    expect(await plans.listOccurrences()).toEqual([declined]);

    const doneInstead = storedOccurrence(plan, {
      dueOn: "2026-12-11",
      state: "done",
      doneOn: "2026-12-11",
    });
    await plans.saveOccurrences([doneInstead]);
    expect(await plans.listOccurrences()).toEqual([doneInstead]);
  });

  it("refuses a declined day on an occurrence that is not declined", async () => {
    const plan = await plans.add(TIDY, day("2026-12-01"));
    const missedWithADeclinedDay = {
      ...storedOccurrence(plan, { dueOn: "2026-12-01", state: "missed" }),
      declinedOn: day("2026-12-02"),
    };

    await expect(
      plans.saveOccurrences([missedWithADeclinedDay]),
    ).rejects.toThrow();
  });

  it("refuses to store a planned occurrence", async () => {
    const plan = await plans.add(TIDY, day("2026-12-01"));
    const planned = {
      ...storedOccurrence(plan, { dueOn: "2026-12-01", state: "missed" }),
      state: "planned" as const,
    };

    await expect(plans.saveOccurrences([planned])).rejects.toThrow(
      "A planned occurrence is derived, never stored",
    );
  });

  it("keeps a plan when its routine is removed, and removes everything at once", async () => {
    const routine = await gym.addRoutine({
      name: "Home routine",
      restSeconds: 60,
      exercises: [],
    });
    const plan = await plans.add(
      {
        category: "gym",
        name: "Gym",
        link: { kind: "routine", id: routine.id },
        rhythm: TUESDAY_EVENING,
        targetKm: null,
      },
      day("2026-12-01"),
    );
    await plans.saveOccurrences([
      storedOccurrence(samplePlan({ id: plan.id }), {
        dueOn: "2026-12-01",
        state: "declined",
      }),
    ]);

    await gym.removeRoutine(routine.id);
    expect((await plans.find(plan.id))?.link).toBeNull();

    await plans.removeAll();
    expect(await plans.list()).toEqual([]);
    expect(await plans.listOccurrences()).toEqual([]);
  });
});
