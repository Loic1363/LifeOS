import { describe, expect, it } from "vitest";
import { DemoDataSeeding } from "../../../src/application/demo/demo-data-seeding.ts";
import {
  addDays,
  calendarDatesEqual,
  daysBetween,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import { instantOfLocalTime } from "../../../src/domain/calendar/local-day.ts";
import { alcoholUnits } from "../../../src/domain/day/day-totals.ts";
import { createDrinkServings } from "../../../src/domain/day/drink-serving.ts";
import { createGoals } from "../../../src/domain/goals/goals.ts";
import type { PlanOccurrence } from "../../../src/domain/plans/occurrence.ts";
import { NO_EVIDENCE } from "../../../src/domain/plans/plan-evidence.ts";
import { planTimeline } from "../../../src/domain/plans/plan-timeline.ts";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.ts";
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
import {
  thumbnailUrlOf,
  validateVideo,
} from "../../../src/domain/learning/video.ts";
import { generatePreviewData } from "./preview-demo-data.ts";
import { REWATCHED_VIDEO } from "./preview-learning.ts";
import {
  LAST_DRINK_DAYS_AGO,
  START_WEIGHT_KG,
  TODAY_WEIGHT_KG,
} from "./preview-days.ts";
import { HIKE_STEPS } from "./preview-garmin.ts";
import { PREVIEW_DAYS } from "./preview-period.ts";
import {
  BATHROOM_PLAN,
  DESK_PLAN,
  PLANTS_PLAN,
  SHEETS_PLAN,
  VACUUM_PLAN,
} from "./preview-plans.ts";

const TODAY = unsafeCalendarDate(2026, 12, 3);
const OTHER_TODAYS = [
  unsafeCalendarDate(2026, 11, 30),
  unsafeCalendarDate(2027, 3, 1),
  unsafeCalendarDate(2028, 2, 29),
];
const PREVIEW = generatePreviewData(TODAY);
const EVENING_OF_TODAY = instantOfLocalTime(TODAY, 21 * 60);

function daysAgo(count: number): string {
  return formatCalendarDate(addDays(TODAY, -count));
}

function unitsOf(drinks: Parameters<typeof createDrinkServings>[0]): number {
  const servings = createDrinkServings(drinks);
  if (!servings.ok) {
    throw new Error("invalid drinks");
  }
  return alcoholUnits(servings.value);
}

function occurrencesOf(name: string): readonly PlanOccurrence[] {
  const plan = PREVIEW.plans.find(
    (candidate) => candidate.details.name === name,
  );
  if (plan === undefined) {
    throw new Error(`no plan ${name}`);
  }
  return plan.occurrences;
}

describe("the preview demo data", () => {
  it("is the same for the same day, and moves with the day", () => {
    expect(generatePreviewData(TODAY)).toEqual(PREVIEW);
    expect(JSON.stringify(generatePreviewData(TODAY))).toBe(
      JSON.stringify(PREVIEW),
    );
    for (const today of OTHER_TODAYS) {
      const other = generatePreviewData(today);
      expect(generatePreviewData(today)).toEqual(other);
      expect(other.days[0]?.date).toBe(
        formatCalendarDate(addDays(today, -(PREVIEW_DAYS - 1))),
      );
      expect(other.days.at(-1)?.date).toBe(formatCalendarDate(today));
      expect(other.days.at(-1)?.weightKg).toBe(TODAY_WEIGHT_KG);
    }
  });

  it("covers the last 120 days, ending today", () => {
    expect(PREVIEW.days[0]?.date).toBe(daysAgo(PREVIEW_DAYS - 1));
    expect(PREVIEW.days.at(-1)?.date).toBe(formatCalendarDate(TODAY));
    expect(PREVIEW.garmin.dailySummaries).toHaveLength(PREVIEW_DAYS);
    expect(PREVIEW.garmin.sleeps).toHaveLength(PREVIEW_DAYS);
    expect(PREVIEW.days.length).toBeGreaterThan(PREVIEW_DAYS * 0.9);
  });

  it("brings the weight gently down to just above 100 kg", () => {
    const weights = PREVIEW.days.flatMap((day) =>
      day.weightKg === null ? [] : [day.weightKg],
    );
    expect(weights.at(-1)).toBe(TODAY_WEIGHT_KG);
    expect(Math.max(...weights)).toBeLessThanOrEqual(START_WEIGHT_KG + 0.5);
    expect(Math.min(...weights)).toBeGreaterThan(100);
    const firstMonth = weights.slice(0, 25);
    const lastMonth = weights.slice(-25);
    const mean = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean(firstMonth) - mean(lastMonth)).toBeGreaterThan(2);
  });

  it("ends with an alcohol-free stretch that started after a timed last drink", () => {
    const lastDrinkDay = PREVIEW.days.find(
      (day) => day.date === daysAgo(LAST_DRINK_DAYS_AGO),
    );
    expect(lastDrinkDay?.drinkTimes.beer).toHaveLength(2);
    const later = PREVIEW.days.filter(
      (day) => day.date > daysAgo(LAST_DRINK_DAYS_AGO),
    );
    expect(later.length).toBeGreaterThan(0);
    expect(later.every((day) => unitsOf(day.drinks) === 0)).toBe(true);
    const earlier = PREVIEW.days.filter(
      (day) => day.date < daysAgo(LAST_DRINK_DAYS_AGO),
    );
    expect(
      earlier.filter((day) => unitsOf(day.drinks) > 0).length,
    ).toBeGreaterThan(15);
  });

  it("holds sleep, steps, runs, gym sessions and a standout day of steps", () => {
    expect(PREVIEW.garmin.sleeps.every((sleep) => (sleep.score ?? 0) > 0)).toBe(
      true,
    );
    expect(
      Math.max(...PREVIEW.garmin.dailySummaries.map((day) => day.steps ?? 0)),
    ).toBe(HIKE_STEPS);
    expect(PREVIEW.garmin.activities.length).toBeGreaterThan(35);
    expect(
      PREVIEW.garmin.activities.some((run) => run.name === "Long run"),
    ).toBe(true);
    expect(PREVIEW.gym.workouts.length).toBeGreaterThan(35);
    expect(
      calendarDatesEqual(PREVIEW.gym.workouts.at(-1)?.day ?? TODAY, TODAY),
    ).toBe(true);
    expect(
      PREVIEW.garmin.activities.some(
        (run) => run.startLocal.slice(0, 10) === formatCalendarDate(TODAY),
      ),
    ).toBe(false);
  });

  it("watches and reads today, and sights words in what was watched or read", () => {
    const viewings = PREVIEW.learning.series.viewings;
    expect(viewings.length).toBeLessThanOrEqual(
      PREVIEW.learning.series.episodes.length,
    );
    expect(calendarDatesEqual(viewings.at(-1)?.day ?? TODAY, TODAY)).toBe(true);
    expect(
      PREVIEW.learning.books.some((book) =>
        book.marks.some((mark) => calendarDatesEqual(mark.day, TODAY)),
      ),
    ).toBe(true);
    expect(PREVIEW.vocabulary.length).toBeGreaterThan(10);
  });

  it("watches ten fictional videos of four fictional channels over the 120 days, one of them twice", () => {
    const { videos } = PREVIEW.learning;

    expect(videos).toHaveLength(10);
    expect(new Set(videos.map((video) => video.channel)).size).toBe(4);
    expect(new Set(videos.map((video) => video.youtubeId)).size).toBe(9);
    expect(
      videos.filter((video) => video.youtubeId === REWATCHED_VIDEO),
    ).toHaveLength(2);
    for (const video of videos) {
      expect(video.youtubeId).toMatch(/^LfOSprev\d{3}$/);
      expect(
        validateVideo({
          ...video,
          thumbnailUrl: thumbnailUrlOf(video.youtubeId),
        }).ok,
      ).toBe(true);
      expect(daysBetween(video.day, TODAY)).toBeGreaterThanOrEqual(0);
      expect(daysBetween(video.day, TODAY)).toBeLessThan(PREVIEW_DAYS);
    }
    expect(calendarDatesEqual(videos.at(-1)?.day ?? TODAY, TODAY)).toBe(true);
    expect(videos.some((video) => video.channelId === null)).toBe(true);
  });

  it("sights words in three of the videos, on the day each was watched", () => {
    const inVideos = PREVIEW.vocabulary.flatMap((word) =>
      word.senses.flatMap((sense) =>
        sense.sightings.flatMap((sighting) =>
          sighting.place.kind === "video" ? [sighting] : [],
        ),
      ),
    );

    expect(inVideos).toHaveLength(5);
    expect(
      new Set(
        inVideos.map((sighting) =>
          sighting.place.kind === "video" ? sighting.place.youtubeId : "",
        ),
      ).size,
    ).toBe(3);
    for (const sighting of inVideos) {
      expect(
        PREVIEW.learning.videos.some(
          (video) =>
            sighting.place.kind === "video" &&
            video.youtubeId === sighting.place.youtubeId &&
            calendarDatesEqual(video.day, sighting.day),
        ),
      ).toBe(true);
    }
  });

  it("has valid goals with a weight plan that started 120 days ago", () => {
    const goals = createGoals(PREVIEW.goals);
    expect(goals.ok).toBe(true);
    expect(PREVIEW.goals.planStartDate).toBe(daysAgo(PREVIEW_DAYS - 1));
  });

  it("puts plans in every state today and in the last days", () => {
    const today = formatCalendarDate(TODAY);
    const vacuum = occurrencesOf(VACUUM_PLAN).find(
      (occurrence) => formatCalendarDate(occurrence.plannedOn) === today,
    );
    expect(vacuum?.state).toBe("declined");
    const plants = occurrencesOf(PLANTS_PLAN).find(
      (occurrence) => occurrence.state === "postponed",
    );
    expect(plants && formatCalendarDate(plants.plannedOn)).toBe(today);
    const bathroom = occurrencesOf(BATHROOM_PLAN).find(
      (occurrence) => formatCalendarDate(occurrence.dueOn) === daysAgo(1),
    );
    expect(bathroom?.state).toBe("missed");
    const desk = occurrencesOf(DESK_PLAN).find(
      (occurrence) => formatCalendarDate(occurrence.dueOn) === today,
    );
    expect(desk?.state).toBe("done");
    const sheets = PREVIEW.plans.find(
      (plan) => plan.details.name === SHEETS_PLAN,
    );
    if (sheets === undefined) {
      throw new Error("no sheets plan");
    }
    const timeline = planTimeline({
      plan: {
        id: 0,
        ...sheets.details,
        link: null,
        activeFrom: sheets.activeFrom,
        pausedOn: null,
        archivedOn: null,
      },
      stored: sheets.occurrences,
      evidence: NO_EVIDENCE,
      today: TODAY,
      until: addDays(TODAY, 30),
      historyFrom: null,
    });
    const open = timeline.find((occurrence) => occurrence.state === "planned");
    expect(open && formatCalendarDate(open.dueOn)).toBe(daysAgo(2));
  });

  it("is accepted as a whole by the application services that store it", async () => {
    const calendarEvents = new FakeCalendarEventRepository();
    const learning = createFakeLearningStore();
    const dayLogs = new FakeDayLogRepository();
    const seeding = new DemoDataSeeding(
      dayLogs,
      new FakeGoalsRepository(),
      new FixedClock(EVENING_OF_TODAY),
      new FakeGarminRecordRepository(),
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
      new FakeSettingsRepository(),
      new FakeProfileRepository(),
      new FakePlanRepository(),
    );
    await seeding.replaceEverythingWith(PREVIEW);
    expect(await seeding.holdsData()).toBe(true);
    expect(await dayLogs.listLoggedDates()).toHaveLength(PREVIEW.days.length);
    expect(await learning.videos.list()).toHaveLength(10);
    const words = await learning.vocabulary.list();
    expect(words).toHaveLength(PREVIEW.vocabulary.length);
    expect(
      words.flatMap((word) =>
        word.senses.flatMap((sense) =>
          sense.sightings.filter((sighting) => sighting.place.kind === "video"),
        ),
      ),
    ).toHaveLength(5);
  });
});
