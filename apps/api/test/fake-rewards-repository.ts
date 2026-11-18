import type { RewardsRepository } from "../src/application/milestones/rewards-repository.js";
import type { CalendarDate } from "../src/domain/calendar/calendar-date.js";
import {
  type CoinEntry,
  type StoredCoinEntry,
  entriesToAdd,
} from "../src/domain/milestones/coins/coin-ledger.js";
import type { DrawnMission } from "../src/domain/milestones/missions/mission.js";
import {
  NO_REWARD_RECORDS,
  type RewardRecords,
  missionsOf,
} from "../src/domain/milestones/reward-records.js";

export class FakeRewardsRepository implements RewardsRepository {
  private records: RewardRecords;
  readonly shownAt = new Map<number, Date>();
  historyGrantedAt: Date | null = null;

  constructor(records: RewardRecords = NO_REWARD_RECORDS) {
    this.records = records;
  }

  static startingOn(missionsStart: CalendarDate): FakeRewardsRepository {
    return new FakeRewardsRepository({ ...NO_REWARD_RECORDS, missionsStart });
  }

  load(): Promise<RewardRecords> {
    return Promise.resolve(this.records);
  }

  addMissions(missions: readonly DrawnMission[]): Promise<void> {
    const added = missions.filter(
      (mission) =>
        !missionsOf(
          this.records.missions,
          mission.period,
          mission.periodStart,
        ).some((known) => known.missionId === mission.missionId),
    );
    this.records = {
      ...this.records,
      missions: [...this.records.missions, ...added],
    };
    return Promise.resolve();
  }

  addCoinEntries(entries: readonly CoinEntry[]): Promise<void> {
    const known = this.records.coinEntries;
    const added = entriesToAdd(entries, known).map(
      (entry, index): StoredCoinEntry => ({
        ...entry,
        id: known.length + index + 1,
        shown: false,
      }),
    );
    this.records = { ...this.records, coinEntries: [...known, ...added] };
    return Promise.resolve();
  }

  markHistoryGranted(at: Date): Promise<void> {
    if (!this.records.historyGranted) {
      this.historyGrantedAt = at;
      this.records = { ...this.records, historyGranted: true };
    }
    return Promise.resolve();
  }

  markShown(entryIds: readonly number[], at: Date): Promise<void> {
    for (const id of entryIds) {
      if (!this.shownAt.has(id)) {
        this.shownAt.set(id, at);
      }
    }
    this.records = {
      ...this.records,
      coinEntries: this.records.coinEntries.map((entry) =>
        entryIds.includes(entry.id) ? { ...entry, shown: true } : entry,
      ),
    };
    return Promise.resolve();
  }

  startOver(missionsStart: CalendarDate): Promise<void> {
    this.shownAt.clear();
    this.historyGrantedAt = null;
    this.records = { ...NO_REWARD_RECORDS, missionsStart };
    return Promise.resolve();
  }
}
