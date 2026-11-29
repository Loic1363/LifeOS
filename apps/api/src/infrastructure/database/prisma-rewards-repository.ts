import type { RewardsRepository } from "../../application/milestones/rewards-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { AchievementCategory } from "../../domain/milestones/achievements/achievement.js";
import type { Parameters } from "../../domain/milestones/achievements/parameters.js";
import type {
  CoinEntry,
  CoinSourceKind,
} from "../../domain/milestones/coins/coin-ledger.js";
import type {
  DrawnMission,
  MissionFamily,
} from "../../domain/milestones/missions/mission.js";
import type { RewardRecords } from "../../domain/milestones/reward-records.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";
import type { MilestoneCoinSource } from "./generated/prisma/enums.js";

const REWARD_STATE_ID = 1;

const SOURCE_COLUMNS: Readonly<Record<CoinSourceKind, MilestoneCoinSource>> = {
  "achievement-tier": "achievement_tier",
  mission: "mission",
  "mission-bonus": "mission_bonus",
  "plan-occurrence": "plan_occurrence",
  "plan-period": "plan_period",
};

const SOURCE_KINDS: Readonly<Record<MilestoneCoinSource, CoinSourceKind>> = {
  achievement_tier: "achievement-tier",
  mission: "mission",
  mission_bonus: "mission-bonus",
  plan_occurrence: "plan-occurrence",
  plan_period: "plan-period",
};

export class PrismaRewardsRepository implements RewardsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async load(): Promise<RewardRecords> {
    const [entries, missions, state] = await Promise.all([
      this.prisma.milestoneCoinEntry.findMany({
        orderBy: { id: "asc" },
        include: { shown: true },
      }),
      this.prisma.milestoneMission.findMany({
        orderBy: [
          { periodStart: "asc" },
          { period: "asc" },
          { position: "asc" },
        ],
      }),
      this.prisma.milestoneRewardState.findUnique({
        where: { id: REWARD_STATE_ID },
      }),
    ]);
    return {
      coinEntries: entries.map((row) => ({
        id: row.id,
        date: fromDateColumn(row.earnedOn),
        amount: row.amount,
        sourceKind: SOURCE_KINDS[row.sourceKind],
        sourceId: row.sourceId,
        label: row.label,
        fromHistory: row.fromHistory,
        shown: row.shown !== null,
      })),
      missions: missions.map((row) => ({
        period: row.period,
        periodStart: fromDateColumn(row.periodStart),
        position: row.position,
        missionId: row.missionId,
        category: row.category as AchievementCategory,
        family: row.family as MissionFamily,
        parameters: row.parameters as Parameters,
        name: row.name,
        amount: row.amount,
        coins: row.coins,
      })),
      missionsStart:
        state === null ? null : fromDateColumn(state.missionsStart),
      historyGranted: state !== null && state.historyGrantedAt !== null,
    };
  }

  async addMissions(missions: readonly DrawnMission[]): Promise<void> {
    await this.prisma.milestoneMission.createMany({
      data: missions.map((mission) => ({
        period: mission.period,
        periodStart: toDateColumn(mission.periodStart),
        position: mission.position,
        missionId: mission.missionId,
        category: mission.category,
        family: mission.family,
        parameters: { ...mission.parameters },
        name: mission.name,
        amount: mission.amount,
        coins: mission.coins,
      })),
      skipDuplicates: true,
    });
  }

  async addCoinEntries(entries: readonly CoinEntry[]): Promise<void> {
    await this.prisma.milestoneCoinEntry.createMany({
      data: entries.map((entry) => ({
        earnedOn: toDateColumn(entry.date),
        amount: entry.amount,
        sourceKind: SOURCE_COLUMNS[entry.sourceKind],
        sourceId: entry.sourceId,
        label: entry.label,
        fromHistory: entry.fromHistory,
      })),
      skipDuplicates: true,
    });
  }

  async markHistoryGranted(at: Date): Promise<void> {
    await this.prisma.milestoneRewardState.updateMany({
      where: { id: REWARD_STATE_ID, historyGrantedAt: null },
      data: { historyGrantedAt: at },
    });
  }

  async markShown(entryIds: readonly number[], at: Date): Promise<void> {
    await this.prisma.milestoneCoinShown.createMany({
      data: entryIds.map((entryId) => ({ entryId, shownAt: at })),
      skipDuplicates: true,
    });
  }

  async startOver(missionsStart: CalendarDate): Promise<void> {
    const start = toDateColumn(missionsStart);
    await this.prisma.$transaction([
      this.prisma.milestoneCoinShown.deleteMany(),
      this.prisma.milestoneCoinEntry.deleteMany(),
      this.prisma.milestoneMission.deleteMany(),
      this.prisma.milestoneRewardState.upsert({
        where: { id: REWARD_STATE_ID },
        create: { id: REWARD_STATE_ID, missionsStart: start },
        update: { missionsStart: start, historyGrantedAt: null },
      }),
    ]);
  }
}
