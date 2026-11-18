import {
  type StoredCoinEntry,
  balanceOf,
  newestFirst,
} from "../../domain/milestones/coins/coin-ledger.js";
import {
  type PendingGains,
  pendingGains,
} from "../../domain/milestones/coins/gains.js";
import type { AchievementCatalogue } from "./achievement-catalogue.js";
import type { MilestonesRunner } from "./milestones-runner.js";
import type { RewardsRepository } from "./rewards-repository.js";

export interface CoinHistory {
  readonly balance: number;
  readonly entries: readonly StoredCoinEntry[];
}

export class GetRewards {
  constructor(
    private readonly rewards: Pick<RewardsRepository, "load">,
    private readonly catalogue: AchievementCatalogue,
    private readonly runner: Pick<MilestonesRunner, "settled">,
  ) {}

  async coins(): Promise<CoinHistory> {
    await this.runner.settled();
    const { coinEntries } = await this.rewards.load();
    return {
      balance: balanceOf(coinEntries),
      entries: newestFirst(coinEntries),
    };
  }

  async gains(): Promise<PendingGains> {
    await this.runner.settled();
    const { coinEntries, missions } = await this.rewards.load();
    return pendingGains(coinEntries, this.catalogue, missions);
  }
}
