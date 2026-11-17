import { Inject, Module, type OnApplicationBootstrap } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  ACHIEVEMENT_CATALOGUE,
  type AchievementCatalogue,
} from "../../application/milestones/achievement-catalogue.js";
import { ARTWORK_STORE } from "../../application/milestones/artwork-store.js";
import { GetMilestones } from "../../application/milestones/get-milestones.js";
import {
  MILESTONES_REPOSITORY,
  type MilestonesRepository,
} from "../../application/milestones/milestones-repository.js";
import { MilestonesRunner } from "../../application/milestones/milestones-runner.js";
import { RunMilestones } from "../../application/milestones/run-milestones.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";
import { loadCatalogueFile } from "../../infrastructure/milestones/catalogue-file.js";
import { FolderArtworkStore } from "../../infrastructure/milestones/folder-artwork-store.js";
import { ClockModule } from "../clock/clock.module.js";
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
  imports: [RepositoryModule, ClockModule],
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
      ) => new RunMilestones(repositories, milestones, catalogue, clock),
      inject: [
        SCORE_REPOSITORIES,
        MILESTONES_REPOSITORY,
        ACHIEVEMENT_CATALOGUE,
        CLOCK,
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
      ) =>
        new GetMilestones(repositories, milestones, catalogue, runner, clock),
      inject: [
        SCORE_REPOSITORIES,
        MILESTONES_REPOSITORY,
        ACHIEVEMENT_CATALOGUE,
        MilestonesRunner,
        CLOCK,
      ],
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
