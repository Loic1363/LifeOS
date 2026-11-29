import { Inject, Module, type OnApplicationBootstrap } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  TRACKING_START_READER,
  type TrackingStartReader,
} from "../../application/fresh-start/tracking-start-reader.js";
import {
  ACHIEVEMENT_CATALOGUE,
  type AchievementCatalogue,
} from "../../application/milestones/achievement-catalogue.js";
import { ARTWORK_STORE } from "../../application/milestones/artwork-store.js";
import { GetMilestones } from "../../application/milestones/get-milestones.js";
import { GetRewards } from "../../application/milestones/get-rewards.js";
import { MarkGainsShown } from "../../application/milestones/mark-gains-shown.js";
import {
  MILESTONES_REPOSITORY,
  type MilestonesRepository,
} from "../../application/milestones/milestones-repository.js";
import { MilestonesRunner } from "../../application/milestones/milestones-runner.js";
import {
  MISSION_CATALOGUE,
  type MissionCatalogue,
} from "../../application/milestones/mission-catalogue.js";
import {
  REWARDS_REPOSITORY,
  type RewardsRepository,
} from "../../application/milestones/rewards-repository.js";
import { RunMilestones } from "../../application/milestones/run-milestones.js";
import {
  PROFILE_REPOSITORY,
  type ProfileRepository,
} from "../../application/profile/profile-repository.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";
import { loadCatalogueFile } from "../../infrastructure/milestones/catalogue-file.js";
import { FolderArtworkStore } from "../../infrastructure/milestones/folder-artwork-store.js";
import { loadMissionCatalogueFile } from "../../infrastructure/milestones/mission-catalogue-file.js";
import { SettlePlans } from "../../application/plans/settle-plans.js";
import { ClockModule } from "../clock/clock.module.js";
import { PlanTimelinesModule } from "../plans/plan-timelines.module.js";
import {
  MILESTONES_CONFIGURATION,
  type MilestonesConfiguration,
} from "../configuration/milestones-configuration.js";
import { RepositoryModule } from "../repository/repository.module.js";
import {
  SCORE_REPOSITORIES,
  scoreRepositoriesProvider,
} from "../score/score-repositories.provider.js";
import { ArtworkController } from "./artwork.controller.js";
import { MilestonesController } from "./milestones.controller.js";
import {
  LoggingMilestonesRunObserver,
  MilestonesAfterChangeInterceptor,
} from "./milestones-triggers.js";

@Module({
  imports: [RepositoryModule, ClockModule, PlanTimelinesModule],
  controllers: [MilestonesController, ArtworkController],
  providers: [
    scoreRepositoriesProvider,
    {
      provide: ACHIEVEMENT_CATALOGUE,
      useFactory: (configuration: MilestonesConfiguration) =>
        loadCatalogueFile(configuration.catalogPath),
      inject: [MILESTONES_CONFIGURATION],
    },
    {
      provide: MISSION_CATALOGUE,
      useFactory: (configuration: MilestonesConfiguration) =>
        loadMissionCatalogueFile(configuration.missionsCatalogPath),
      inject: [MILESTONES_CONFIGURATION],
    },
    {
      provide: ARTWORK_STORE,
      useFactory: (configuration: MilestonesConfiguration) =>
        new FolderArtworkStore(configuration.artworkPath),
      inject: [MILESTONES_CONFIGURATION],
    },
    {
      provide: RunMilestones,
      useFactory: (
        repositories: ScoreRepositories,
        milestones: MilestonesRepository,
        catalogue: AchievementCatalogue,
        clock: Clock,
        rewards: RewardsRepository,
        missions: MissionCatalogue,
        profile: ProfileRepository,
        trackingStart: TrackingStartReader,
        plans: SettlePlans,
      ) =>
        new RunMilestones(
          repositories,
          milestones,
          catalogue,
          clock,
          rewards,
          missions,
          profile,
          trackingStart,
          plans,
        ),
      inject: [
        SCORE_REPOSITORIES,
        MILESTONES_REPOSITORY,
        ACHIEVEMENT_CATALOGUE,
        CLOCK,
        REWARDS_REPOSITORY,
        MISSION_CATALOGUE,
        PROFILE_REPOSITORY,
        TRACKING_START_READER,
        SettlePlans,
      ],
    },
    {
      provide: MilestonesRunner,
      useFactory: (run: RunMilestones) =>
        new MilestonesRunner(run, new LoggingMilestonesRunObserver()),
      inject: [RunMilestones],
    },
    {
      provide: GetMilestones,
      useFactory: (
        repositories: ScoreRepositories,
        milestones: MilestonesRepository,
        catalogue: AchievementCatalogue,
        runner: MilestonesRunner,
        clock: Clock,
        rewards: RewardsRepository,
        missions: MissionCatalogue,
        profile: ProfileRepository,
        trackingStart: TrackingStartReader,
      ) =>
        new GetMilestones(
          repositories,
          milestones,
          catalogue,
          runner,
          clock,
          rewards,
          missions,
          profile,
          trackingStart,
        ),
      inject: [
        SCORE_REPOSITORIES,
        MILESTONES_REPOSITORY,
        ACHIEVEMENT_CATALOGUE,
        MilestonesRunner,
        CLOCK,
        REWARDS_REPOSITORY,
        MISSION_CATALOGUE,
        PROFILE_REPOSITORY,
        TRACKING_START_READER,
      ],
    },
    {
      provide: GetRewards,
      useFactory: (
        rewards: RewardsRepository,
        catalogue: AchievementCatalogue,
        runner: MilestonesRunner,
      ) => new GetRewards(rewards, catalogue, runner),
      inject: [REWARDS_REPOSITORY, ACHIEVEMENT_CATALOGUE, MilestonesRunner],
    },
    {
      provide: MarkGainsShown,
      useFactory: (rewards: RewardsRepository, clock: Clock) =>
        new MarkGainsShown(rewards, clock),
      inject: [REWARDS_REPOSITORY, CLOCK],
    },
    { provide: APP_INTERCEPTOR, useClass: MilestonesAfterChangeInterceptor },
  ],
  exports: [MilestonesRunner],
})
export class MilestonesModule implements OnApplicationBootstrap {
  constructor(
    @Inject(MilestonesRunner) private readonly runner: MilestonesRunner,
  ) {}

  onApplicationBootstrap(): void {
    this.runner.request();
  }
}
