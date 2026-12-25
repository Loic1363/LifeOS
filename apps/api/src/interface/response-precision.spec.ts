import { FakePlanRepository } from "../../test/fake-plan-repository.js";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../test/fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../test/fake-gym-repository.js";
import { FakeMilestonesRepository } from "../../test/fake-milestones-repository.js";
import { FakeProfileRepository } from "../../test/fake-profile-repository.js";
import { FakeRewardsRepository } from "../../test/fake-rewards-repository.js";
import { FakeSettingsRepository } from "../../test/fake-settings-repository.js";
import { createFakeLearningStore } from "../../test/fake-learning-repositories.js";
import { FixedClock } from "../../test/fixed-clock.js";
import { type TestApi, startTestApi } from "../../test/start-test-api.js";
import { DemoDataSeeding } from "../application/demo/demo-data-seeding.js";
import { generateDemoData } from "../application/demo/generate-demo-data.js";
import { unsafeCalendarDate } from "../domain/calendar/calendar-date.js";
import {
  QUANTITY_DECIMALS,
  WEIGHT_DECIMALS,
} from "./precision/response-precision.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const NOW = new Date("2026-11-13T18:00:00Z");

const ROUTES = [
  "/api/days/2026-11-13",
  "/api/days/2026-11-07",
  "/api/days?from=2025-11-13&to=2026-11-13",
  "/api/streak",
  "/api/goals",
  "/api/weeks/2026-W46?through=2026-11-13",
  "/api/weeks/2026-W46/targets?through=2026-11-13",
  "/api/weeks?from=2025-W43&to=2026-W46",
  "/api/weights?from=2025-10-20&to=2026-11-13",
  "/api/weight-plan",
  "/api/drink-statistics/2026-11-13",
  "/api/drink-statistics/2026-03-31",
  "/api/garmin/days?from=2025-11-13&to=2026-11-13",
  "/api/garmin/activities?from=2025-11-13&to=2026-11-13",
  "/api/garmin/running-weeks?from=2025-W47&to=2026-W46",
  "/api/calendar/calendars",
  "/api/calendar/occurrences?from=2025-11-13&to=2026-11-13",
  "/api/calendar/occurrences?from=2026-11-09&to=2026-11-15",
  "/api/records",
  "/api/score",
  "/api/score?date=2026-06-30",
  "/api/score/history?from=2025-11-20&to=2026-11-13",
  "/api/social",
  "/api/social?date=2026-06-30",
  "/api/milestones/character",
  "/api/milestones/achievements",
];

const WEIGHT_FIELDS = new Set([
  "weightKg",
  "startWeightKg",
  "endWeightKg",
  "latestWeightKg",
  "targetWeightKg",
  "changeKg",
  "targetChangeKg",
  "differenceKg",
  "weightChangeKg",
  "fastKg",
  "slowKg",
  "middleKg",
  "requiredKgPerWeek",
  "kgPerWeek",
  "thresholdKg",
  "fromKg",
  "remainingKg",
]);

interface NumberFound {
  readonly path: string;
  readonly field: string;
  readonly value: number;
}

function numbersIn(value: unknown, path = "", field = ""): NumberFound[] {
  if (typeof value === "number") {
    return [{ path, field, value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      numbersIn(item, `${path}[${String(index)}]`, field),
    );
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, item]) =>
      numbersIn(item, `${path}.${key}`, key),
    );
  }
  return [];
}

function hasAtMostDecimals(value: number, decimals: number): boolean {
  return Number(value.toFixed(decimals)) === value;
}

let api: TestApi;
const bodies = new Map<string, { text: string; json: unknown }>();

beforeAll(async () => {
  const dayLogs = new FakeDayLogRepository();
  const goals = new FakeGoalsRepository();
  const clock = new FixedClock(NOW);
  const garminRecords = new FakeGarminRecordRepository();
  const garminSyncLog = new FakeGarminSyncLog();
  const calendarEvents = new FakeCalendarEventRepository();
  const calendars = new FakeCalendarRepository(calendarEvents);
  const learning = createFakeLearningStore();
  const gym = new FakeGymRepository();
  await new DemoDataSeeding(
    dayLogs,
    goals,
    clock,
    garminRecords,
    garminSyncLog,
    calendars,
    calendarEvents,
    learning.series,
    learning.books,
    learning.videos,
    learning.vocabulary,
    gym,
    new FakeMilestonesRepository(),
    new FakeRewardsRepository(),
    new FakeSettingsRepository(),
    new FakeProfileRepository(),
    new FakePlanRepository(),
  ).replaceEverythingWith(generateDemoData(TODAY));
  api = await startTestApi({
    dayLogs,
    goals,
    clock,
    garminRecords,
    garminSyncLog,
    calendars,
    calendarEvents,
    gym,
  });
  for (const route of ROUTES) {
    const response = await request(api.server).get(route).expect(200);
    bodies.set(route, { text: response.text, json: response.body });
  }
});

afterAll(async () => {
  await api.app.close();
});

describe("the numbers of every API response over a year of demo data", () => {
  it.each(ROUTES)("carry no floating-point noise in %s", (route) => {
    const body = bodies.get(route);
    expect(body).toBeDefined();
    expect(body?.text).not.toMatch(/\d\.\d{7,}/);
    expect(body?.text).not.toMatch(/\de[+-]?\d/i);
    const numbers = numbersIn(body?.json);
    expect(numbers.length).toBeGreaterThan(0);
    for (const { path, field, value } of numbers) {
      const decimals = WEIGHT_FIELDS.has(field)
        ? WEIGHT_DECIMALS
        : QUANTITY_DECIMALS;
      expect(
        hasAtMostDecimals(value, decimals),
        `${path} = ${String(value)}`,
      ).toBe(true);
    }
  });

  it("round weights to 3 decimals and quantities to 6", () => {
    expect(WEIGHT_DECIMALS).toBe(3);
    expect(QUANTITY_DECIMALS).toBe(6);
  });
});
