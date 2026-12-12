import { describe, expect, it } from "vitest";
import {
  HUNDRED_PAGES_A_WEEK,
  THREE_TIMES_A_WEEK,
  TUESDAY_EVENING,
  day,
  samplePlan,
  storedOccurrence,
  timeOfPeriod,
} from "../../../test/plan-samples.js";
import type { OccurrenceStanding } from "../plans/occurrence-actions.js";
import type { PlanOccurrence } from "../plans/occurrence.js";
import type { Plan } from "../plans/plan.js";
import { planCalendarOccurrence } from "./plan-occurrences.js";

const GYM: Plan = samplePlan({
  id: 7,
  category: "gym",
  name: "Home routine",
  rhythm: TUESDAY_EVENING,
});

function standing(plan: Plan, occurrence: PlanOccurrence): OccurrenceStanding {
  return {
    plan,
    occurrence,
    limits: { actions: [], doneWithin: null, postponeWithin: null },
  };
}

describe("a plan occurrence in the calendar", () => {
  it("keeps a declined occurrence on its own date, whatever the day it was declined", () => {
    const declined = storedOccurrence(GYM, {
      dueOn: "2026-12-15",
      state: "declined",
      declinedOn: "2026-12-02",
    });

    expect(planCalendarOccurrence(standing(GYM, declined))).toMatchObject({
      startDate: { year: 2026, month: 12, day: 15 },
      endDate: { year: 2026, month: 12, day: 15 },
    });
  });

  it("is an item of no source on its time window", () => {
    const occurrence = storedOccurrence(GYM, {
      dueOn: "2026-12-01",
      state: "declined",
    });

    expect(planCalendarOccurrence(standing(GYM, occurrence))).toMatchObject({
      key: "plan-7@2026-12-01",
      kind: "plan",
      source: null,
      calendarId: null,
      eventId: null,
      title: "Home routine",
      allDay: false,
      startDate: day("2026-12-01"),
      startMinute: 1140,
      endDate: day("2026-12-01"),
      endMinute: 1200,
      recurring: false,
      run: null,
    });
  });

  it("is shown at its new day once postponed, and keeps the key of its due date", () => {
    const postponed = storedOccurrence(GYM, {
      dueOn: "2026-12-01",
      state: "postponed",
      plannedOn: "2026-12-03",
    });
    const item = planCalendarOccurrence(standing(GYM, postponed));

    expect(item.key).toBe("plan-7@2026-12-01");
    expect(item.startDate).toEqual(day("2026-12-03"));
    expect(item.plan?.occurrence.state).toBe("postponed");
  });

  it("is shown on the day it was done when that was another day", () => {
    const tidy = samplePlan({ id: 1 });
    const doneAfterAPostponement = storedOccurrence(tidy, {
      dueOn: "2026-12-08",
      plannedOn: "2026-12-10",
      state: "done",
      doneOn: "2026-12-09",
    });

    expect(
      planCalendarOccurrence(standing(tidy, doneAfterAPostponement)),
    ).toMatchObject({
      allDay: true,
      startDate: day("2026-12-09"),
      startMinute: null,
      endMinute: null,
    });
  });

  it("shows one time of a frequency on the day it was done, all day", () => {
    const vacuum = samplePlan({
      id: 4,
      name: "Vacuum",
      rhythm: THREE_TIMES_A_WEEK,
      activeFrom: day("2026-11-30"),
    });
    const done = storedOccurrence(
      vacuum,
      timeOfPeriod("2026-11-30", "2026-12-06", {
        dueOn: "2026-11-30",
        state: "done",
        doneOn: "2026-12-03",
      }),
    );

    expect(planCalendarOccurrence(standing(vacuum, done))).toMatchObject({
      key: "plan-4@2026-11-30",
      kind: "plan",
      title: "Vacuum",
      allDay: true,
      startDate: day("2026-12-03"),
      startMinute: null,
      endDate: day("2026-12-03"),
      endMinute: null,
    });
  });

  it("puts the result of a period on the last day of its period, all day", () => {
    const reading = samplePlan({
      id: 3,
      category: "reading",
      name: "Read",
      rhythm: HUNDRED_PAGES_A_WEEK,
    });
    const reached = storedOccurrence(reading, {
      dueOn: "2026-12-06",
      state: "done",
      doneOn: "2026-12-03",
      amount: 110,
    });

    expect(planCalendarOccurrence(standing(reading, reached))).toMatchObject({
      allDay: true,
      startDate: day("2026-12-06"),
      endDate: day("2026-12-06"),
    });
  });
});
