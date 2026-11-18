import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { CoinEntry } from "../../domain/milestones/coins/coin-ledger.js";
import type { DrawnMission } from "../../domain/milestones/missions/mission.js";
import type { RewardRecords } from "../../domain/milestones/reward-records.js";

export interface RewardsRepository {
  load(): Promise<RewardRecords>;
  addMissions(missions: readonly DrawnMission[]): Promise<void>;
  addCoinEntries(entries: readonly CoinEntry[]): Promise<void>;
  markHistoryGranted(at: Date): Promise<void>;
  markShown(entryIds: readonly number[], at: Date): Promise<void>;
  startOver(missionsStart: CalendarDate): Promise<void>;
}

export const REWARDS_REPOSITORY = Symbol("RewardsRepository");
