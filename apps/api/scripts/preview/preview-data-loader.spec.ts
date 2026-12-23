import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoDataSeeding } from "../../src/application/demo/demo-data-seeding.ts";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../src/domain/calendar/calendar-date.ts";
import { instantOfLocalTime } from "../../src/domain/calendar/local-day.ts";
import {
  DEFAULT_SETTINGS,
  type Settings,
} from "../../src/domain/settings/settings.ts";
import type { DemoDataDatabase } from "../../src/interface/demo/demo-data-database.ts";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../test/fake-calendar-repositories.ts";
import { FakeDayLogRepository } from "../../test/fake-day-log-repository.ts";
import { FakeGarminRecordRepository } from "../../test/fake-garmin-records.ts";
import { FakeGarminSyncLog } from "../../test/fake-garmin-sync-log.ts";
import { FakeGoalsRepository } from "../../test/fake-goals-repository.ts";
import { FakeGymRepository } from "../../test/fake-gym-repository.ts";
import { createFakeLearningStore } from "../../test/fake-learning-repositories.ts";
import { FakeMilestonesRepository } from "../../test/fake-milestones-repository.ts";
import { FakePlanRepository } from "../../test/fake-plan-repository.ts";
import { FakeProfileRepository } from "../../test/fake-profile-repository.ts";
import { FakeRewardsRepository } from "../../test/fake-rewards-repository.ts";
import { FakeSettingsRepository } from "../../test/fake-settings-repository.ts";
import { FixedClock } from "../../test/fixed-clock.ts";
import { PREVIEW_DAYS } from "./demo/preview-period.ts";
import { loadPreviewDataInto, outcomeFor } from "./preview-data-loader.ts";

const FIRST_START = unsafeCalendarDate(2026, 12, 18);
const LATER_START = unsafeCalendarDate(2026, 12, 23);
const EVENING = 21 * 60;
const BEFORE_FIVE = 3 * 60;

const CHOSEN: Settings = {
  ...DEFAULT_SETTINGS,
  themeId: "default-dark",
  styleId: "studio",
  language: "fr",
};

function previewDatabase() {
  const clock = new FixedClock(instantOfLocalTime(FIRST_START, EVENING));
  const calendarEvents = new FakeCalendarEventRepository();
  const learning = createFakeLearningStore();
  const garminRecords = new FakeGarminRecordRepository();
  const dayLogs = new FakeDayLogRepository();
  const settings = new FakeSettingsRepository();
  const seeding = new DemoDataSeeding(
    dayLogs,
    new FakeGoalsRepository(),
    clock,
    garminRecords,
    new FakeGarminSyncLog(),
    new FakeCalendarRepository(calendarEvents),
    calendarEvents,
    learning.series,
    learning.books,
    learning.videos,
    learning.vocabulary,
    new FakeGymRepository(),
    new FakeMilestonesRepository(),
    new FakeRewardsRepository(),
    settings,
    new FakeProfileRepository(),
    new FakePlanRepository(),
  );
  const database: DemoDataDatabase = {
    clock,
    seeding,
    settings,
    close: () => Promise.resolve(),
  };
  const startOn = (day: CalendarDate, minute = EVENING): void => {
    clock.moveTo(instantOfLocalTime(day, minute));
  };
  const lastSleep = async (): Promise<string | undefined> => {
    const sleeps = await garminRecords.findSleeps(
      addDays(LATER_START, -PREVIEW_DAYS),
      addDays(LATER_START, 1),
    );
    return sleeps
      .map(({ date }) => formatCalendarDate(date))
      .sort()
      .at(-1);
  };
  const loggedDays = async (): Promise<readonly string[]> =>
    (await dayLogs.listLoggedDates()).map(formatCalendarDate).sort();
  return { database, settings, startOn, lastSleep, loggedDays };
}

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("outcomeFor", () => {
  it("loads an empty preview database, and always on a reset", () => {
    expect(
      outcomeFor("when-empty-or-old", {
        holdsData: false,
        reachesToday: false,
      }),
    ).toBe("loaded");
    expect(outcomeFor("fresh", { holdsData: true, reachesToday: true })).toBe(
      "loaded",
    );
  });

  it("keeps demo data that reach today, and generates again those that end before", () => {
    expect(
      outcomeFor("when-empty-or-old", { holdsData: true, reachesToday: true }),
    ).toBe("kept");
    expect(
      outcomeFor("when-empty-or-old", { holdsData: true, reachesToday: false }),
    ).toBe("refreshed");
  });
});

describe("loadPreviewDataInto", () => {
  it("fills an empty preview database up to today", async () => {
    const preview = previewDatabase();

    expect(
      await loadPreviewDataInto(preview.database, "when-empty-or-old"),
    ).toBe("loaded");
    expect(await preview.lastSleep()).toBe(formatCalendarDate(FIRST_START));
  });

  it("keeps the data on a later start of the same day", async () => {
    const preview = previewDatabase();
    await loadPreviewDataInto(preview.database, "when-empty-or-old");
    await preview.settings.save(CHOSEN);

    expect(
      await loadPreviewDataInto(preview.database, "when-empty-or-old"),
    ).toBe("kept");
    expect(await preview.settings.load()).toEqual(CHOSEN);
  });

  it("generates the data again up to today on a later day, and keeps the settings", async () => {
    const preview = previewDatabase();
    await loadPreviewDataInto(preview.database, "when-empty-or-old");
    await preview.settings.save(CHOSEN);
    preview.startOn(LATER_START);

    expect(
      await loadPreviewDataInto(preview.database, "when-empty-or-old"),
    ).toBe("refreshed");
    expect(await preview.lastSleep()).toBe(formatCalendarDate(LATER_START));
    const days = await preview.loggedDays();
    expect(days.at(-1)).toBe(formatCalendarDate(LATER_START));
    expect(days.length).toBeLessThanOrEqual(PREVIEW_DAYS);
    expect(await preview.settings.load()).toEqual(CHOSEN);
  });

  it("counts a start before five in the morning as the day before, like the app", async () => {
    const preview = previewDatabase();
    await loadPreviewDataInto(preview.database, "when-empty-or-old");
    preview.startOn(addDays(FIRST_START, 1), BEFORE_FIVE);

    expect(
      await loadPreviewDataInto(preview.database, "when-empty-or-old"),
    ).toBe("kept");
  });

  it("puts the default settings back on a reset", async () => {
    const preview = previewDatabase();
    await loadPreviewDataInto(preview.database, "when-empty-or-old");
    await preview.settings.save(CHOSEN);

    expect(await loadPreviewDataInto(preview.database, "fresh")).toBe("loaded");
    expect(await preview.settings.load()).toEqual(DEFAULT_SETTINGS);
  });
});
