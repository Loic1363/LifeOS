import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { samplePlan } from "../../../test/plan-samples.js";
import { describe, expect, it } from "vitest";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.js";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.js";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  addDays,
  calendarDateRange,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { EVERY_SOURCE_INCLUDED } from "../../domain/calendars/automatic-sources.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import { DemoDataSeeding } from "./demo-data-seeding.js";
import { generateDemoData } from "./generate-demo-data.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const NOW = new Date("2026-11-13T18:00:00Z");

function seedingWith(
  dayLogs = new FakeDayLogRepository(),
  goals = new FakeGoalsRepository(),
  garminRecords = new FakeGarminRecordRepository(),
  garminSyncLog = new FakeGarminSyncLog(),
) {
  const calendarEvents = new FakeCalendarEventRepository();
  const calendars = new FakeCalendarRepository(calendarEvents);
  const learning = createFakeLearningStore();
  const gym = new FakeGymRepository();
  const settings = new FakeSettingsRepository();
  const profile = new FakeProfileRepository();
  const plans = new FakePlanRepository();
  return {
    learning,
    plans,
    gym,
    settings,
    profile,
    dayLogs,
    goals,
    garminRecords,
    garminSyncLog,
    calendars,
    calendarEvents,
    seeding: new DemoDataSeeding(
      dayLogs,
      goals,
      new FixedClock(NOW),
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
      settings,
      profile,
      plans,
    ),
  };
}

describe("DemoDataSeeding.holdsData", () => {
  it("is false for an empty database", async () => {
    expect(await seedingWith().seeding.holdsData()).toBe(false);
  });

  it("is true once a day is logged", async () => {
    const dayLogs = new FakeDayLogRepository([
      { ...emptyDayLog(TODAY), mood: 3 },
    ]);
    expect(await seedingWith(dayLogs).seeding.holdsData()).toBe(true);
  });

  it("is true once any goal is set", async () => {
    const goals = new FakeGoalsRepository({
      ...EMPTY_GOALS,
      weeklyRunningKm: 20,
    });
    expect(
      await seedingWith(new FakeDayLogRepository(), goals).seeding.holdsData(),
    ).toBe(true);
  });
});

describe("DemoDataSeeding.garminReaches", () => {
  it("tells whether the Garmin data hold a summary of that day", async () => {
    const { seeding } = seedingWith();
    expect(await seeding.garminReaches(TODAY)).toBe(false);

    await seeding.replaceEverythingWith(generateDemoData(TODAY));

    expect(await seeding.garminReaches(TODAY)).toBe(true);
    expect(await seeding.garminReaches(addDays(TODAY, 1))).toBe(false);
  });
});

describe("DemoDataSeeding and the plans", () => {
  it("counts a plan as data to replace", async () => {
    const { plans, seeding } = seedingWith();
    const plan = samplePlan();
    await plans.add(
      {
        category: plan.category,
        name: plan.name,
        link: plan.link,
        rhythm: plan.rhythm,
        targetKm: plan.targetKm,
      },
      plan.activeFrom,
    );

    expect(await seeding.holdsData()).toBe(true);
  });
});

describe("DemoDataSeeding and Garmin", () => {
  it("counts Garmin records and syncs as data to replace", async () => {
    const { garminRecords, seeding } = seedingWith();
    await garminRecords.upsertDailySummaries(
      generateDemoData(TODAY).garmin.dailySummaries.slice(0, 1),
      NOW,
    );
    expect(await seeding.holdsData()).toBe(true);

    const withSync = seedingWith();
    await withSync.garminSyncLog.start(
      "manual",
      { from: TODAY, to: TODAY },
      NOW,
    );
    expect(await withSync.seeding.holdsData()).toBe(true);
  });

  it("replaces the Garmin records and clears the sync log", async () => {
    const demo = generateDemoData(TODAY);
    const { garminRecords, garminSyncLog, seeding } = seedingWith();
    await garminSyncLog.start("manual", { from: TODAY, to: TODAY }, NOW);
    await garminRecords.upsertActivities(
      demo.garmin.activities
        .slice(0, 1)
        .map((run) => ({ ...run, activityId: 1 })),
      NOW,
    );

    await seeding.replaceEverythingWith(demo);

    expect(garminSyncLog.entries).toEqual([]);
    expect(garminRecords.dailySummaries.all()).toHaveLength(
      demo.garmin.dailySummaries.length,
    );
    expect(garminRecords.sleeps.all()).toHaveLength(demo.garmin.sleeps.length);
    expect(garminRecords.activities.all().map((run) => run.activityId)).toEqual(
      demo.garmin.activities.map((run) => run.activityId),
    );
    expect(garminRecords.fetchTimes.every((time) => time === NOW)).toBe(true);
  });
});

describe("DemoDataSeeding.replaceEverythingWith", () => {
  it("writes every demo day and the goals through the use cases", async () => {
    const demo = generateDemoData(TODAY);
    const { dayLogs, goals, seeding } = seedingWith();
    await seeding.replaceEverythingWith(demo);

    const logged = (await dayLogs.listLoggedDates()).map(formatCalendarDate);
    expect(logged).toEqual(demo.days.map((day) => day.date));
    expect(await dayLogs.findFirstWeight()).toEqual({
      date: unsafeCalendarDate(2025, 10, 20),
      weightKg: 111.5,
    });
    expect(await dayLogs.findLastWeight()).toEqual({
      date: TODAY,
      weightKg: 101,
    });
    expect(await goals.load()).toEqual({
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
      weeklyRunningKm: 20,
      weeklyEnglishEpisodes: 5,
      weeklyEnglishHours: 5,
      weeklyPagesRead: 100,
      weeklyNewSenses: 30,
      weeklyOutings: 2,
      weeklyGymSessions: 3,
      nightlySleepMinutes: 480,
      bedtimeMinute: 1410,
      planStartDate: TODAY,
      planStartWeightKg: 101,
      targetWeightKg: 80,
      targetWeightDate: unsafeCalendarDate(2027, 11, 13),
      weeklyWeightChangeKg: -0.4,
    });
  });

  it("removes the logged days the demo data does not hold", async () => {
    const demo = generateDemoData(TODAY);
    const demoDates = new Set(demo.days.map((day) => day.date));
    const gapInRange = calendarDateRange(
      unsafeCalendarDate(2025, 10, 20),
      TODAY,
    ).find((date) => !demoDates.has(formatCalendarDate(date)));
    if (gapInRange === undefined) {
      throw new Error("The demo data should leave some days unlogged");
    }
    const outsideRange = unsafeCalendarDate(2024, 5, 1);
    const dayLogs = new FakeDayLogRepository([
      { ...emptyDayLog(outsideRange), memo: "Real entry" },
      { ...emptyDayLog(gapInRange), weightKg: 99.9 },
    ]);
    await seedingWith(dayLogs).seeding.replaceEverythingWith(demo);
    expect(await dayLogs.find(outsideRange)).toBeNull();
    expect(await dayLogs.find(gapInRange)).toBeNull();
    expect(dayLogs.size).toBe(demo.days.length);
  });

  it("refuses demo days the domain rules reject, before any goal is written", async () => {
    const demo = generateDemoData(TODAY);
    const firstDay = demo.days[0];
    if (firstDay === undefined) {
      throw new Error("The demo data should hold days");
    }
    const { goals, seeding } = seedingWith();
    await expect(
      seeding.replaceEverythingWith({
        ...demo,
        days: [{ ...firstDay, mood: 9 }],
      }),
    ).rejects.toThrow("The request is invalid");
    expect(await goals.load()).toEqual(EMPTY_GOALS);
  });
});

describe("DemoDataSeeding, the settings and the profile", () => {
  it('goes back to the default theme, the Classic style and the demo profile named "Alex", without a photo', async () => {
    const { settings, profile, seeding } = seedingWith();
    await settings.save({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
      drinksLayout: "tabs",
      statisticsFrom: unsafeCalendarDate(2026, 11, 25),
    });
    await profile.save({
      displayName: "Somebody else",
      birthDate: unsafeCalendarDate(1990, 6, 15),
      heightCm: 182,
    });
    await profile.replacePhoto({
      mediaType: "image/png",
      content: new Uint8Array([137, 80, 78, 71]),
    });

    await seeding.replaceEverythingWith(generateDemoData(TODAY));

    expect(await settings.load()).toEqual({
      themeId: "default",
      styleId: "atlas",
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: null,
    });
    expect(await profile.load()).toEqual({
      displayName: "Alex",
      birthDate: null,
      heightCm: null,
      photoId: null,
    });
    expect(profile.photoCount()).toBe(0);
  });
});

describe("DemoDataSeeding and the calendar", () => {
  it("does not count the two empty default calendars as data", async () => {
    expect(await seedingWith().seeding.holdsData()).toBe(false);
  });

  it("counts calendar events as data to replace", async () => {
    const { seeding, calendarEvents } = seedingWith();
    await calendarEvents.add({
      calendarId: 1,
      title: "Dentist",
      notes: null,
      allDay: true,
      dayOff: false,
      startDate: TODAY,
      startMinute: null,
      endDate: TODAY,
      endMinute: null,
      recurrence: null,
    });

    expect(await seeding.holdsData()).toBe(true);
  });

  it('keeps "My calendar" alone, as it was at the start, holding every demo event', async () => {
    const { seeding, calendars, calendarEvents } = seedingWith();
    const family = await calendars.add({
      name: "Family",
      color: "heart",
      visible: false,
      sources: EVERY_SOURCE_INCLUDED,
    });
    await calendars.update(1, {
      name: "Home",
      color: "body",
      visible: false,
      sources: { ...EVERY_SOURCE_INCLUDED, runs: false },
    });
    await calendarEvents.add({
      calendarId: family.id,
      title: "Dentist",
      notes: null,
      allDay: true,
      dayOff: false,
      startDate: TODAY,
      startMinute: null,
      endDate: TODAY,
      endMinute: null,
      recurrence: null,
    });
    const demo = generateDemoData(TODAY);

    await seeding.replaceEverythingWith(demo);
    await seeding.replaceEverythingWith(demo);

    expect(await calendars.list()).toEqual([
      {
        id: 1,
        name: "My calendar",
        color: "sleep",
        visible: true,
        sources: EVERY_SOURCE_INCLUDED,
        isDefault: true,
        eventCount: 17,
      },
    ]);
    expect(await calendarEvents.count()).toBe(17);
    expect(calendarEvents.all().every((event) => event.calendarId === 1)).toBe(
      true,
    );
  });
});

describe("DemoDataSeeding and learning", () => {
  it("holds data once a series or a book is in the library", async () => {
    const withSeries = seedingWith();
    await withSeries.learning.series.add({
      tvmazeId: 1,
      name: "A series",
      premiered: null,
      ended: null,
      network: null,
      tvmazeUrl: null,
      episodes: [],
      cover: null,
      status: "want",
      takenAt: NOW,
    });
    const withBook = seedingWith();
    await withBook.learning.books.add({
      title: "A book",
      authors: [],
      language: "french",
      pageCount: null,
      status: "want",
      finishedOn: null,
      openLibraryWorkKey: null,
      openLibraryEditionKey: null,
      cover: null,
    });

    expect(await withSeries.seeding.holdsData()).toBe(true);
    expect(await withBook.seeding.holdsData()).toBe(true);
  });

  it("writes the demo series with its viewings and the four books, replacing the library", async () => {
    const { seeding, learning } = seedingWith();
    await learning.books.add({
      title: "A book that was there",
      authors: [],
      language: "french",
      pageCount: null,
      status: "want",
      finishedOn: null,
      openLibraryWorkKey: null,
      openLibraryEditionKey: null,
      cover: null,
    });
    const demo = generateDemoData(TODAY);

    await seeding.replaceEverythingWith(demo);
    await seeding.replaceEverythingWith(demo);

    const [series, ...otherSeries] = await learning.series.list();
    const books = await learning.books.list();
    expect(otherSeries).toEqual([]);
    expect(series).toMatchObject({
      name: "The Office",
      status: "in_progress",
      coverId: null,
      refreshedAt: NOW,
    });
    expect(series?.episodes).toHaveLength(72);
    expect(series?.viewings).toHaveLength(43);
    expect(
      (await learning.videos.list()).map((video) => [
        video.title,
        video.channel,
        video.thumbnailUrl,
      ]),
    ).toEqual([
      [
        "Small talk at the coffee machine",
        "Brackenmoor English",
        "https://i.ytimg.com/vi/LfOSdemo101/mqdefault.jpg",
      ],
      [
        "Ten office idioms, explained slowly",
        "Brackenmoor English",
        "https://i.ytimg.com/vi/LfOSdemo102/mqdefault.jpg",
      ],
      [
        "How paper is made, from pulp to ream",
        "Quillfeather History",
        "https://i.ytimg.com/vi/LfOSdemo103/mqdefault.jpg",
      ],
    ]);
    expect(books.map((book) => book.title)).toEqual([
      "L'Étranger",
      "La plus secrète mémoire des hommes",
      "Atomic Habits",
      "Project Hail Mary",
    ]);
    expect(books.map((book) => book.marks.length)).toEqual([5, 7, 7, 4]);
    expect(books.every((book) => book.coverId === null)).toBe(true);
  });
});
