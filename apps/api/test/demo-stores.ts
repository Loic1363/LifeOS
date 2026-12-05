import { DemoDataSeeding } from "../src/application/demo/demo-data-seeding.js";
import { generateDemoData } from "../src/application/demo/generate-demo-data.js";
import { NO_PLANS } from "../src/application/plans/current-plan-timelines.js";
import type { ScoreRepositories } from "../src/application/score/score-sources.js";
import type { CalendarDate } from "../src/domain/calendar/calendar-date.js";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "./fake-calendar-repositories.js";
import { FakeDayLogRepository } from "./fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "./fake-garmin-records.js";
import { FakeGarminSyncLog } from "./fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "./fake-goals-repository.js";
import { FakeGymRepository } from "./fake-gym-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "./fake-learning-repositories.js";
import { FakeMilestonesRepository } from "./fake-milestones-repository.js";
import { FakePlanRepository } from "./fake-plan-repository.js";
import { FakeProfileRepository } from "./fake-profile-repository.js";
import { FakeRewardsRepository } from "./fake-rewards-repository.js";
import { FakeSettingsRepository } from "./fake-settings-repository.js";
import type { FixedClock } from "./fixed-clock.js";

export interface DemoStores {
  readonly dayLogs: FakeDayLogRepository;
  readonly goals: FakeGoalsRepository;
  readonly garminRecords: FakeGarminRecordRepository;
  readonly learning: FakeLearningStore;
  readonly gym: FakeGymRepository;
  readonly milestones: FakeMilestonesRepository;
  readonly rewards: FakeRewardsRepository;
  readonly settings: FakeSettingsRepository;
  readonly profile: FakeProfileRepository;
  readonly plans: FakePlanRepository;
}

export async function demoStores(
  today: CalendarDate,
  clock: FixedClock,
): Promise<DemoStores> {
  const stores: DemoStores = {
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    garminRecords: new FakeGarminRecordRepository(),
    learning: createFakeLearningStore(),
    gym: new FakeGymRepository(),
    milestones: new FakeMilestonesRepository(),
    rewards: new FakeRewardsRepository(),
    settings: new FakeSettingsRepository(),
    profile: new FakeProfileRepository(),
    plans: new FakePlanRepository(),
  };
  const calendarEvents = new FakeCalendarEventRepository();
  await new DemoDataSeeding(
    stores.dayLogs,
    stores.goals,
    clock,
    stores.garminRecords,
    new FakeGarminSyncLog(),
    new FakeCalendarRepository(calendarEvents),
    calendarEvents,
    stores.learning.series,
    stores.learning.books,
    stores.learning.videos,
    stores.learning.vocabulary,
    stores.gym,
    stores.milestones,
    stores.rewards,
    stores.settings,
    stores.profile,
    stores.plans,
  ).replaceEverythingWith(generateDemoData(today));
  return stores;
}

export function scoreRepositoriesOf(stores: DemoStores): ScoreRepositories {
  return {
    dayLogs: stores.dayLogs,
    garminRecords: stores.garminRecords,
    goals: stores.goals,
    gym: stores.gym,
    series: stores.learning.series,
    books: stores.learning.books,
    videos: stores.learning.videos,
    vocabulary: stores.learning.vocabulary,
    plans: NO_PLANS,
  };
}
