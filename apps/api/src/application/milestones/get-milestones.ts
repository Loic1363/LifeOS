import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { lifeHistoryCountedFrom } from "../../domain/fresh-start/counted-history.js";
import {
  type AchievementStates,
  type Character,
  achievementStatesOf,
  characterOf,
} from "../../domain/milestones/character.js";
import { coinsFrom } from "../../domain/milestones/coins/coin-ledger.js";
import {
  type CurrentMissions,
  coinBalance,
  currentMissions,
} from "../../domain/milestones/reward-records.js";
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
import type { MilestonesRunner } from "./milestones-runner.js";
import type { MissionCatalogue } from "./mission-catalogue.js";
import type { RewardsRepository } from "./rewards-repository.js";

export interface CharacterWithRewards extends Character {
  readonly balance: number;
  readonly missions: CurrentMissions;
}

export interface AchievementStatesWithCoins extends AchievementStates {
  readonly coinsFromAchievements: number;
}

export class GetMilestones {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly milestones: MilestonesRepository,
    private readonly catalogue: AchievementCatalogue,
    private readonly runner: Pick<MilestonesRunner, "settled">,
    private readonly clock: Clock,
    private readonly rewards: Pick<RewardsRepository, "load">,
    private readonly missions: MissionCatalogue,
    private readonly profile: ProfileReader,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async character(): Promise<CharacterWithRewards> {
    await this.runner.settled();
    const today = defaultEntryDate(this.clock.now());
    const [loaded, records, rewards, start] = await Promise.all([
      loadLifeHistory(this.repositories, this.profile, today),
      this.milestones.load(),
      this.rewards.load(),
      milestonesCountedFrom(this.trackingStart),
    ]);
    const history = lifeHistoryCountedFrom(loaded, start);
    return {
      ...characterOf(records, history, this.catalogue, today),
      balance: coinBalance(rewards),
      missions: currentMissions(rewards, history, this.missions, today),
    };
  }

  async achievements(): Promise<AchievementStatesWithCoins> {
    await this.runner.settled();
    const today = defaultEntryDate(this.clock.now());
    const [loaded, records, rewards, start] = await Promise.all([
      loadLifeHistory(this.repositories, this.profile, today),
      this.milestones.load(),
      this.rewards.load(),
      milestonesCountedFrom(this.trackingStart),
    ]);
    const history = lifeHistoryCountedFrom(loaded, start);
    return {
      ...achievementStatesOf(records, history, this.catalogue, today),
      coinsFromAchievements: coinsFrom(rewards.coinEntries, "achievement-tier"),
    };
  }
}
