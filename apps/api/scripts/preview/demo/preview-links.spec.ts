import { describe, expect, it } from "vitest";
import { DemoDataSeeding } from "../../../src/application/demo/demo-data-seeding.ts";
import { GetStatisticsInsights } from "../../../src/application/statistics/get-statistics-insights.ts";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import type { StatisticsPeriodDays } from "../../../src/domain/statistics/statistics-thresholds.ts";
import { FakeCalendarEventRepository } from "../../../test/fake-calendar-repositories.ts";
import { FakeCalendarRepository } from "../../../test/fake-calendar-repositories.ts";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.ts";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.ts";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.ts";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.ts";
import { FakeGymRepository } from "../../../test/fake-gym-repository.ts";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.ts";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.ts";
import { FakePlanRepository } from "../../../test/fake-plan-repository.ts";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.ts";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.ts";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.ts";
import { FixedClock } from "../../../test/fixed-clock.ts";
import { generatePreviewData } from "./preview-demo-data.ts";
import {
  energyLostAfter,
  minutesSleptAfter,
  sleepScoreLostAfter,
} from "./preview-links.ts";

async function insightsOn(today: CalendarDate, days: StatisticsPeriodDays) {
  const events = new FakeCalendarEventRepository();
  const learning = createFakeLearningStore();
  const dayLogs = new FakeDayLogRepository();
  const goals = new FakeGoalsRepository();
  const gym = new FakeGymRepository();
  const garminRecords = new FakeGarminRecordRepository();
  const settings = new FakeSettingsRepository();
  const clock = new FixedClock(
    new Date(`${formatCalendarDate(today)}T17:00:00Z`),
  );
  await new DemoDataSeeding(
    dayLogs,
    goals,
    clock,
    garminRecords,
    new FakeGarminSyncLog(),
    new FakeCalendarRepository(events),
    events,
    learning.series,
    learning.books,
    learning.videos,
    learning.vocabulary,
    gym,
    new FakeMilestonesRepository(),
    new FakeRewardsRepository(),
    settings,
    new FakeProfileRepository(),
    new FakePlanRepository(),
  ).replaceEverythingWith(generatePreviewData(today));
  return new GetStatisticsInsights(
    { dayLogs, garminRecords, goals, gym, settings, ...learning },
    clock,
  ).execute(days, "en");
}

const TUESDAY = unsafeCalendarDate(2026, 12, 15);

describe("the links of the preview demo data", () => {
  it.each([
    ["a Tuesday", TUESDAY],
    ["a Friday", unsafeCalendarDate(2026, 12, 18)],
    ["a Sunday in March", unsafeCalendarDate(2027, 3, 7)],
  ])(
    "shows over 90 days, on %s, what the drinks and the coffees do",
    async (_, today) => {
      const { links } = await insightsOn(today, 90);
      const linked = links.map(
        ({ first, second, delay, direction }) =>
          `${first} ${direction} ${second} ${delay}`,
      );

      expect(linked).toEqual(
        expect.arrayContaining([
          "alcoholicDrinks opposite sleepScore nextNight",
          "alcoholicDrinks opposite energy nextDay",
          "coffee opposite sleepDuration nextNight",
        ]),
      );
      expect(links.length).toBeLessThanOrEqual(8);
    },
  );

  it("has a sentence for the day and one for the week", async () => {
    const { sentences } = await insightsOn(TUESDAY, 30);

    expect(sentences.day).not.toBeNull();
    expect(sentences.week).not.toBeNull();
  });

  it("changes nothing after a day without a drink, a coffee or a log", () => {
    const twoCoffees = {
      drinks: [
        {
          type: "coffee" as const,
          sizeMl: null,
          quantity: 2,
          abvPercent: null,
        },
      ],
    };

    expect(sleepScoreLostAfter(twoCoffees)).toBe(0);
    expect(energyLostAfter(twoCoffees)).toBe(0);
    expect(minutesSleptAfter(twoCoffees)).toBe(0);
    expect(sleepScoreLostAfter(undefined)).toBe(0);
    expect(energyLostAfter(undefined)).toBe(0);
    expect(minutesSleptAfter(undefined)).toBe(0);
  });
});
