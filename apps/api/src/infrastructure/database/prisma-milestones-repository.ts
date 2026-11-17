import type { MilestonesRepository } from "../../application/milestones/milestones-repository.js";
import type { UnlockedTier } from "../../domain/milestones/achievements/standing.js";
import type { DailyXp } from "../../domain/milestones/experience.js";
import type { LevelUp } from "../../domain/milestones/level-ups.js";
import type { MilestoneRecords } from "../../domain/milestones/milestone-records.js";
import type { TraitWeek } from "../../domain/milestones/traits/trait-weeks.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export class PrismaMilestonesRepository implements MilestonesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async load(): Promise<MilestoneRecords> {
    const [dailyXp, unlockedTiers, levelUps, traitWeeks] = await Promise.all([
      this.prisma.milestoneDailyXp.findMany({ orderBy: { date: "asc" } }),
      this.prisma.milestoneAchievementTier.findMany({
        orderBy: [{ unlockedOn: "asc" }, { achievementId: "asc" }],
      }),
      this.prisma.milestoneLevelUp.findMany({ orderBy: { level: "asc" } }),
      this.prisma.milestoneTraitWeek.findMany({
        orderBy: [{ weekStart: "asc" }, { trait: "asc" }],
      }),
    ]);
    return {
      dailyXp: dailyXp.map((row) => ({
        date: fromDateColumn(row.date),
        score: row.score,
        xp: row.xp,
      })),
      unlockedTiers: unlockedTiers.map((row) => ({
        achievementId: row.achievementId,
        tier: row.tier,
        unlockedOn: fromDateColumn(row.unlockedOn),
        xp: row.xp,
      })),
      levelUps: levelUps.map((row) => ({
        level: row.level,
        newStage: row.newStage,
        date: fromDateColumn(row.reachedOn),
        totalXp: row.totalXp,
      })),
      traitWeeks: traitWeeks.map((row) => ({
        weekStart: fromDateColumn(row.weekStart),
        trait: row.trait,
        state: row.state,
        reading: {
          kind: row.reading,
          value: row.value,
          lower: row.lowerThreshold,
          upper: row.upperThreshold,
        },
      })),
    };
  }

  async addDailyXp(days: readonly DailyXp[]): Promise<void> {
    await this.prisma.milestoneDailyXp.createMany({
      data: days.map((day) => ({
        date: toDateColumn(day.date),
        score: day.score,
        xp: day.xp,
      })),
      skipDuplicates: true,
    });
  }

  async addUnlockedTiers(tiers: readonly UnlockedTier[]): Promise<void> {
    await this.prisma.milestoneAchievementTier.createMany({
      data: tiers.map((tier) => ({
        achievementId: tier.achievementId,
        tier: tier.tier,
        unlockedOn: toDateColumn(tier.unlockedOn),
        xp: tier.xp,
      })),
      skipDuplicates: true,
    });
  }

  async addLevelUps(levelUps: readonly LevelUp[]): Promise<void> {
    await this.prisma.milestoneLevelUp.createMany({
      data: levelUps.map((levelUp) => ({
        level: levelUp.level,
        newStage: levelUp.newStage,
        reachedOn: toDateColumn(levelUp.date),
        totalXp: levelUp.totalXp,
      })),
      skipDuplicates: true,
    });
  }

  async addTraitWeeks(weeks: readonly TraitWeek[]): Promise<void> {
    await this.prisma.milestoneTraitWeek.createMany({
      data: weeks.map((week) => ({
        weekStart: toDateColumn(week.weekStart),
        trait: week.trait,
        state: week.state,
        reading: week.reading.kind,
        value: week.reading.value,
        lowerThreshold: week.reading.lower,
        upperThreshold: week.reading.upper,
      })),
      skipDuplicates: true,
    });
  }

  async removeAll(): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.milestoneLevelUp.deleteMany(),
      this.prisma.milestoneAchievementTier.deleteMany(),
      this.prisma.milestoneTraitWeek.deleteMany(),
      this.prisma.milestoneDailyXp.deleteMany(),
    ]);
  }
}
