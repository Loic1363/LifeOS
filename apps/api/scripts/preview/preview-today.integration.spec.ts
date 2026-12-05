import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DemoDataSeeding } from "../../src/application/demo/demo-data-seeding.ts";
import { MilestonesRunner } from "../../src/application/milestones/milestones-runner.ts";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
} from "../../src/domain/calendar/calendar-date.ts";
import { defaultEntryDate } from "../../src/domain/calendar/entry-date.ts";
import {
  formatIsoWeek,
  isoWeekOf,
} from "../../src/domain/calendar/iso-week.ts";
import { SystemClock } from "../../src/infrastructure/clock/system-clock.ts";
import { PrismaBookRepository } from "../../src/infrastructure/database/prisma-book-repository.ts";
import { PrismaCalendarEventRepository } from "../../src/infrastructure/database/prisma-calendar-event-repository.ts";
import { PrismaCalendarRepository } from "../../src/infrastructure/database/prisma-calendar-repository.ts";
import { PrismaDayLogRepository } from "../../src/infrastructure/database/prisma-day-log-repository.ts";
import { PrismaFreshStartRepository } from "../../src/infrastructure/database/prisma-fresh-start-repository.ts";
import { PrismaGarminRecordRepository } from "../../src/infrastructure/database/prisma-garmin-record-repository.ts";
import { PrismaGarminSyncLog } from "../../src/infrastructure/database/prisma-garmin-sync-log.ts";
import { PrismaGoalsRepository } from "../../src/infrastructure/database/prisma-goals-repository.ts";
import { PrismaGymRepository } from "../../src/infrastructure/database/prisma-gym-repository.ts";
import { PrismaMilestonesRepository } from "../../src/infrastructure/database/prisma-milestones-repository.ts";
import { PrismaPlanRepository } from "../../src/infrastructure/database/prisma-plan-repository.ts";
import { PrismaProfileRepository } from "../../src/infrastructure/database/prisma-profile-repository.ts";
import { PrismaRewardsRepository } from "../../src/infrastructure/database/prisma-rewards-repository.ts";
import { PrismaSeriesRepository } from "../../src/infrastructure/database/prisma-series-repository.ts";
import { PrismaSettingsRepository } from "../../src/infrastructure/database/prisma-settings-repository.ts";
import { PrismaVideoRepository } from "../../src/infrastructure/database/prisma-video-repository.ts";
import { PrismaVocabularyRepository } from "../../src/infrastructure/database/prisma-vocabulary-repository.ts";
import { AppModule } from "../../src/interface/app.module.ts";
import { configureApp } from "../../src/interface/configure-app.ts";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../test/integration/test-database.ts";
import { generatePreviewData } from "./demo/preview-demo-data.ts";
import { LAST_DRINK_DAYS_AGO, TODAY_WEIGHT_KG } from "./demo/preview-days.ts";
import { OUTBOUND_VARIABLES_CLEARED } from "./preview-environment.ts";

type Body = Readonly<Record<string, unknown>>;

const prisma = createTestPrismaClient();
const clock = new SystemClock();
const today: CalendarDate = defaultEntryDate(clock.now());
const savedVariables = new Map(
  OUTBOUND_VARIABLES_CLEARED.map((name) => [name, process.env[name]]),
);
let app: NestExpressApplication | undefined;

function date(daysAgo: number): string {
  return formatCalendarDate(addDays(today, -daysAgo));
}

async function get(path: string): Promise<Body> {
  if (app === undefined) {
    throw new Error("the API did not start");
  }
  const response = await request(app.getHttpServer()).get(path);
  expect(response.status, path).toBe(200);
  return response.body as Body;
}

function listOf(body: Body, key: string): readonly Body[] {
  const value = body[key];
  if (!Array.isArray(value)) {
    throw new Error(`${key} is not a list`);
  }
  return value as readonly Body[];
}

function objectOf(body: Body, key: string): Body {
  const value = body[key];
  if (typeof value !== "object" || value === null) {
    throw new Error(`${key} is empty`);
  }
  return value as Body;
}

beforeAll(async () => {
  for (const name of OUTBOUND_VARIABLES_CLEARED) {
    process.env[name] = "";
  }
  await truncateAll(prisma);
  await new DemoDataSeeding(
    new PrismaDayLogRepository(prisma),
    new PrismaGoalsRepository(prisma),
    clock,
    new PrismaGarminRecordRepository(prisma),
    new PrismaGarminSyncLog(prisma),
    new PrismaCalendarRepository(prisma),
    new PrismaCalendarEventRepository(prisma),
    new PrismaSeriesRepository(prisma),
    new PrismaBookRepository(prisma),
    new PrismaVideoRepository(prisma),
    new PrismaVocabularyRepository(prisma),
    new PrismaGymRepository(prisma),
    new PrismaMilestonesRepository(prisma),
    new PrismaRewardsRepository(prisma),
    new PrismaSettingsRepository(prisma),
    new PrismaProfileRepository(prisma),
    new PrismaPlanRepository(prisma),
    new PrismaFreshStartRepository(prisma),
  ).replaceEverythingWith(generatePreviewData(today));
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const started = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(started);
  await started.init();
  await started.get(MilestonesRunner).settled();
  app = started;
}, 120_000);

afterAll(async () => {
  await app?.get(MilestonesRunner).settled();
  await app?.close();
  await truncateAll(prisma);
  await prisma.$disconnect();
  for (const [name, value] of savedVariables) {
    if (value === undefined) {
      Reflect.deleteProperty(process.env, name);
    } else {
      process.env[name] = value;
    }
  }
});

describe("Today on the preview demo data", () => {
  it("opens on today, with a logged weight and a logging streak", async () => {
    expect((await get("/api/days/default"))["date"]).toBe(date(0));
    expect((await get(`/api/days/${date(0)}`))["weightKg"]).toBe(
      TODAY_WEIGHT_KG,
    );
    expect(
      listOf(await get(`/api/days?from=${date(30)}&to=${date(0)}`), "days")
        .length,
    ).toBeGreaterThan(25);
    expect((await get("/api/streak"))["current"]).toBeGreaterThan(14);
    expect(
      (
        await get(
          `/api/weeks/${formatIsoWeek(isoWeekOf(today))}?through=${date(0)}`,
        )
      )["loggedDays"],
    ).toBeGreaterThan(0);
    expect((await get("/api/goals"))["targetWeightKg"]).toBe(92);
  });

  it("has an evolution score with three tracked pillars and a weekly history", async () => {
    const score = await get("/api/score");
    const pillars = listOf(score, "pillars");
    expect(pillars.map((pillar) => pillar["key"])).toEqual(
      expect.arrayContaining(["health", "social", "learning"]),
    );
    for (const pillar of pillars) {
      expect(pillar["points"], String(pillar["key"])).toBeGreaterThan(0);
    }
    const weeks = listOf(
      await get(`/api/score/history?from=${date(83)}&to=${date(0)}`),
      "weeks",
    );
    expect(weeks.length).toBeGreaterThanOrEqual(12);
    expect(weeks.filter((week) => Number(week["total"]) > 0).length).toBe(
      weeks.length,
    );
  });

  it("has a weight plan with a next milestone under 100 kg", async () => {
    const plan = await get("/api/weight-plan");
    const next = objectOf(plan, "nextThreshold");
    expect(next["thresholdKg"]).toBe(100);
    expect(Number(next["remainingKg"])).toBeGreaterThan(0);
  });

  it("has sleep and steps every day, runs and running weeks", async () => {
    const days = listOf(
      await get(`/api/garmin/days?from=${date(13)}&to=${date(0)}`),
      "days",
    );
    expect(days).toHaveLength(14);
    for (const day of days) {
      expect(objectOf(day, "sleep")["score"]).toBeGreaterThan(0);
      expect(day["steps"]).toBeGreaterThan(0);
    }
    const runs = listOf(
      await get(
        `/api/garmin/activities?from=${date(27)}&to=${date(0)}&runs=true`,
      ),
      "activities",
    );
    expect(runs.length).toBeGreaterThanOrEqual(6);
    const weeks = listOf(
      await get(
        `/api/garmin/running-weeks?from=${formatIsoWeek(isoWeekOf(addDays(today, -21)))}&to=${formatIsoWeek(isoWeekOf(today))}&through=${date(0)}`,
      ),
      "weeks",
    );
    expect(weeks.some((week) => Number(week["distanceM"]) > 0)).toBe(true);
  });

  it("has a gym session today and in the current week", async () => {
    expect(
      listOf(await get(`/api/gym/days/${date(0)}`), "workouts"),
    ).toHaveLength(1);
    expect(
      objectOf(await get(`/api/gym/overview?date=${date(0)}`), "week")[
        "sessions"
      ],
    ).toBeGreaterThanOrEqual(1);
  });

  it("is in an alcohol-free stretch that started after the last drink", async () => {
    const stretch = await get("/api/alcohol-free-stretch");
    expect(stretch["state"]).toBe("counting");
    expect(stretch["lastDrinkDay"]).toBe(date(LAST_DRINK_DAYS_AGO));
  });

  it("has plans done, declined, postponed, open and overdue today, and one missed yesterday", async () => {
    const items = listOf(await get(`/api/plans/day?date=${date(0)}`), "items");
    const states = items.map((item) => item["state"]);
    expect(states).toEqual(
      expect.arrayContaining(["done", "declined", "postponed", "planned"]),
    );
    expect(items.some((item) => item["overdueSince"] !== null)).toBe(true);
    const yesterday = listOf(
      await get(`/api/plans/day?date=${date(1)}`),
      "items",
    );
    expect(yesterday.map((item) => item["state"])).toContain("missed");
    expect(listOf(await get("/api/plans"), "plans").length).toBeGreaterThan(5);
  });

  it("has an episode watched and pages read today", async () => {
    const learning = await get(`/api/learning/days/${date(0)}`);
    expect(listOf(learning, "viewings").length).toBeGreaterThan(0);
    expect(listOf(learning, "reading").length).toBeGreaterThan(0);
  });

  it("has every record the Source records column shows", async () => {
    const records = await get("/api/records");
    for (const key of [
      "longestRun",
      "bestSleep",
      "longestStreak",
      "lowestWeight",
      "mostSteps",
      "bestRunningWeek",
      "mostGymSessions",
    ]) {
      expect(records[key], key).not.toBeNull();
    }
  });

  it("answers the fresh start state", async () => {
    expect(await get("/api/fresh-start")).toBeDefined();
  });
});
