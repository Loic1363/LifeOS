import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { lifeHistoryCountedFrom } from "../../domain/fresh-start/counted-history.js";
import { milestoneAdditions } from "../../domain/milestones/milestone-records.js";
import { rewardAdditions } from "../../domain/milestones/reward-records.js";
import type { Clock } from "../clock.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
  milestonesCountedFrom,
} from "../fresh-start/tracking-start-reader.js";
import type { ScoreRepositories } from "../score/score-sources.js";
import type { AchievementCatalogue } from "./achievement-catalogue.js";
import { type ProfileReader, loadLifeHistory } from "./life-history-reader.js";
import type { MilestonesRepository } from "./milestones-repository.js";
import type { RunAdditions } from "./milestones-runner.js";
import type { MissionCatalogue } from "./mission-catalogue.js";
import type { RewardsRepository } from "./rewards-repository.js";

export interface PlanSettlement {
  execute(): Promise<unknown>;
}

export const NOTHING_TO_SETTLE: PlanSettlement = {
  execute: () => Promise.resolve(),
};

export class RunMilestones {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly milestones: MilestonesRepository,
    private readonly catalogue: AchievementCatalogue,
    private readonly clock: Clock,
    private readonly rewards: RewardsRepository,
    private readonly missions: MissionCatalogue,
    private readonly profile: ProfileReader,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
    private readonly plans: PlanSettlement = NOTHING_TO_SETTLE,
  ) {}

  async execute(): Promise<RunAdditions> {
    const now = this.clock.now();
    const today = defaultEntryDate(now);
    await this.plans.execute();
    const [loaded, records, rewardRecords, start] = await Promise.all([
      loadLifeHistory(this.repositories, this.profile, today),
      this.milestones.load(),
      this.rewards.load(),
      milestonesCountedFrom(this.trackingStart),
    ]);
    const history = lifeHistoryCountedFrom(loaded, start);
    const additions = milestoneAdditions(
      records,
      history,
      this.catalogue,
      today,
    );
    const rewards = rewardAdditions(
      rewardRecords,
      [...records.unlockedTiers, ...additions.unlockedTiers],
      history,
      this.catalogue,
      this.missions,
      today,
    );
    await this.milestones.addDailyXp(additions.dailyXp);
    await this.milestones.addTraitWeeks(additions.traitWeeks);
    await this.milestones.addUnlockedTiers(additions.unlockedTiers);
    await this.milestones.addLevelUps(additions.levelUps);
    await this.rewards.addMissions(rewards.missions);
    await this.rewards.addCoinEntries(rewards.coinEntries);
    if (!rewardRecords.historyGranted) {
      await this.rewards.markHistoryGranted(now);
    }
    return { ...additions, rewards };
  }
}
