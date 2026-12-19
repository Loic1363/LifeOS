import { describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testSleep } from "../../../test/garmin-records.js";
import { PUSH_UP, repsSet } from "../../../test/gym-records.js";
import { weighedDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import {
  INSIGHT_AREAS,
  type InsightArea,
} from "../../domain/insights/insight-charts.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { GetAreaInsights } from "./get-area-insights.js";

const MONDAY = unsafeCalendarDate(2026, 11, 16);
const SUNDAY = addDays(MONDAY, -1);
const NOON_ON_MONDAY = new Date("2026-11-16T11:00:00Z");
const THREE_AT_NIGHT_ON_MONDAY = new Date("2026-11-16T02:00:00Z");

function nightsEndingOn(
  last: CalendarDate,
  scores: readonly number[],
): ReturnType<typeof testSleep>[] {
  return scores.map((score, index) =>
    testSleep(addDays(last, index - scores.length + 1), { score }),
  );
}

function useCase(
  parts: {
    dayLogs?: FakeDayLogRepository;
    garminRecords?: FakeGarminRecordRepository;
    goals?: FakeGoalsRepository;
    gym?: FakeGymRepository;
    now?: Date;
  } = {},
): GetAreaInsights {
  return new GetAreaInsights(
    {
      dayLogs: parts.dayLogs ?? new FakeDayLogRepository(),
      garminRecords: parts.garminRecords ?? new FakeGarminRecordRepository(),
      goals: parts.goals ?? new FakeGoalsRepository(),
      gym: parts.gym ?? new FakeGymRepository(),
    },
    new FixedClock(parts.now ?? NOON_ON_MONDAY),
  );
}

describe("GetAreaInsights", () => {
  it("answers for the log day when no date is given", async () => {
    expect((await useCase().execute("sleep", "en")).date).toEqual(MONDAY);
    expect(
      (await useCase({ now: THREE_AT_NIGHT_ON_MONDAY }).execute("sleep", "en"))
        .date,
    ).toEqual(SUNDAY);
  });

  it("answers for a given past day and refuses a future one", async () => {
    expect((await useCase().execute("sleep", "en", "2026-11-10")).date).toEqual(
      unsafeCalendarDate(2026, 11, 10),
    );
    await expect(
      useCase().execute("sleep", "en", "2026-11-17"),
    ).rejects.toThrow(InvalidInputError);
    await expect(useCase().execute("sleep", "en", "yesterday")).rejects.toThrow(
      InvalidInputError,
    );
  });

  it("lists the charts of each area, without a sentence while nothing is recorded", async () => {
    const chartsOf = async (area: InsightArea) =>
      (await useCase().execute(area, "en")).charts.map((chart) => chart.chart);

    expect(await chartsOf("body")).toEqual(["weight"]);
    expect(await chartsOf("sleep")).toEqual(["sleepScore", "sleepStages"]);
    expect(await chartsOf("activity")).toEqual(["runningDistance", "steps"]);
    expect(await chartsOf("heart")).toEqual([
      "restingHeartRate",
      "stress",
      "bodyBattery",
    ]);
    expect(await chartsOf("drinks")).toEqual([
      "alcoholicDrinks",
      "alcoholFreeDays",
      "alcoholEnergy",
      "water",
      "coffee",
    ]);
    expect(await chartsOf("gym")).toEqual([]);
    for (const area of INSIGHT_AREAS) {
      const view = await useCase().execute(area, "en");
      expect(view.area).toBe(area);
      expect(view.charts.every((chart) => chart.insight === null)).toBe(true);
    }
  });

  it("reads further back than the thirty nights of the chart", async () => {
    const garminRecords = new FakeGarminRecordRepository({
      sleeps: nightsEndingOn(MONDAY, [
        90,
        ...Array.from({ length: 44 }, () => 60),
        79,
      ]),
    });

    const view = await useCase({ garminRecords }).execute("sleep", "en");

    expect(view.charts[0]?.insight).toMatchObject({
      text: "79 last night, your best in 45 nights",
      tone: "good",
      rule: "record",
      period: { kind: "day", date: MONDAY },
    });
  });

  it("reads one year and no further", async () => {
    const yearOfNights = Array.from({ length: 364 }, () => 60);
    const garminRecords = new FakeGarminRecordRepository({
      sleeps: nightsEndingOn(MONDAY, [95, 95, ...yearOfNights, 79]),
    });

    const view = await useCase({ garminRecords }).execute("sleep", "en");

    expect(view.charts[0]?.insight?.text).toBe(
      "79 last night, your best in 365 nights",
    );
  });

  it("leaves out what was recorded after the day asked", async () => {
    const garminRecords = new FakeGarminRecordRepository({
      sleeps: nightsEndingOn(MONDAY, [60, 60, 60, 60, 60, 60, 60, 79, 99]),
    });

    const view = await useCase({ garminRecords }).execute(
      "sleep",
      "en",
      "2026-11-15",
    );

    expect(view.charts[0]?.insight?.text).toBe(
      "79 last night, your best in 8 nights",
    );
  });

  it("judges the weight against the plan of the goals", async () => {
    const start = addDays(MONDAY, -9);
    const goals = new FakeGoalsRepository({
      ...EMPTY_GOALS,
      planStartDate: start,
      planStartWeightKg: 101,
      targetWeightKg: 80,
      targetWeightDate: addDays(start, 365),
    });
    const weights = [100.3, 103, 103, 103, 103, 100.5, 100.4, 100.6];
    const dayLogs = new FakeDayLogRepository(
      weights.map((weightKg, index) =>
        weighedDay(addDays(MONDAY, index - weights.length + 1), weightKg),
      ),
    );

    const view = await useCase({ dayLogs, goals }).execute("body", "en");

    expect(view.charts).toMatchObject([
      {
        chart: "weight",
        insight: { text: "3 weigh-ins on plan in a row", tone: "good" },
      },
    ]);
  });

  it("gives one gym sentence per exercise done, with its identifier", async () => {
    const gym = new FakeGymRepository();
    for (let week = 8; week >= 1; week -= 1) {
      await gym.addWorkout({
        day: addDays(MONDAY, -week * 7),
        routineId: null,
        startMinute: null,
        durationSeconds: null,
        notes: null,
        sets: [repsSet(PUSH_UP, week === 1 ? 30 : 8)],
      });
    }

    const view = await useCase({ gym }).execute("gym", "en");

    expect(view.charts).toMatchObject([
      {
        chart: "gymVolume",
        exerciseId: PUSH_UP.id,
        insight: {
          text: "30 reps last week, your best in 8 weeks",
          period: { kind: "week", date: addDays(MONDAY, -7) },
        },
      },
    ]);
  });
});
