import type { MilestonesRepository } from "../src/application/milestones/milestones-repository.js";
import { formatCalendarDate } from "../src/domain/calendar/calendar-date.js";
import type { UnlockedTier } from "../src/domain/milestones/achievements/standing.js";
import type { DailyXp } from "../src/domain/milestones/experience.js";
import type { LevelUp } from "../src/domain/milestones/level-ups.js";
import {
  type MilestoneRecords,
  NO_MILESTONE_RECORDS,
} from "../src/domain/milestones/milestone-records.js";
import type { TraitWeek } from "../src/domain/milestones/traits/trait-weeks.js";

function withoutKnown<Row>(
  known: readonly Row[],
  added: readonly Row[],
  keyOf: (row: Row) => string,
): readonly Row[] {
  const keys = new Set(known.map(keyOf));
  return [...known, ...added.filter((row) => !keys.has(keyOf(row)))];
}

export class FakeMilestonesRepository implements MilestonesRepository {
  private records: MilestoneRecords;

  constructor(records: MilestoneRecords = NO_MILESTONE_RECORDS) {
    this.records = records;
  }

  load(): Promise<MilestoneRecords> {
    return Promise.resolve(this.records);
  }

  addDailyXp(days: readonly DailyXp[]): Promise<void> {
    this.records = {
      ...this.records,
      dailyXp: withoutKnown(this.records.dailyXp, days, (day) =>
        formatCalendarDate(day.date),
      ),
    };
    return Promise.resolve();
  }

  addUnlockedTiers(tiers: readonly UnlockedTier[]): Promise<void> {
    this.records = {
      ...this.records,
      unlockedTiers: withoutKnown(
        this.records.unlockedTiers,
        tiers,
        (tier) => `${tier.achievementId} ${tier.tier}`,
      ),
    };
    return Promise.resolve();
  }

  addLevelUps(levelUps: readonly LevelUp[]): Promise<void> {
    this.records = {
      ...this.records,
      levelUps: withoutKnown(this.records.levelUps, levelUps, (levelUp) =>
        String(levelUp.level),
      ),
    };
    return Promise.resolve();
  }

  addTraitWeeks(weeks: readonly TraitWeek[]): Promise<void> {
    this.records = {
      ...this.records,
      traitWeeks: withoutKnown(
        this.records.traitWeeks,
        weeks,
        (week) => `${formatCalendarDate(week.weekStart)} ${week.trait}`,
      ),
    };
    return Promise.resolve();
  }

  removeAll(): Promise<void> {
    this.records = NO_MILESTONE_RECORDS;
    return Promise.resolve();
  }
}
