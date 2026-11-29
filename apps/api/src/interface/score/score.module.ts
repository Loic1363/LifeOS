import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  TRACKING_START_READER,
  type TrackingStartReader,
} from "../../application/fresh-start/tracking-start-reader.js";
import { GetScore } from "../../application/score/get-score.js";
import { ListScoreHistory } from "../../application/score/list-score-history.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";
import { ClockModule } from "../clock/clock.module.js";
import { PlanTimelinesModule } from "../plans/plan-timelines.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { ScoreController } from "./score.controller.js";
import {
  SCORE_REPOSITORIES,
  scoreRepositoriesProvider,
} from "./score-repositories.provider.js";

@Module({
  imports: [RepositoryModule, ClockModule, PlanTimelinesModule],
  controllers: [ScoreController],
  providers: [
    scoreRepositoriesProvider,
    {
      provide: GetScore,
      useFactory: (
        repositories: ScoreRepositories,
        clock: Clock,
        trackingStart: TrackingStartReader,
      ) => new GetScore(repositories, clock, trackingStart),
      inject: [SCORE_REPOSITORIES, CLOCK, TRACKING_START_READER],
    },
    {
      provide: ListScoreHistory,
      useFactory: (
        repositories: ScoreRepositories,
        clock: Clock,
        trackingStart: TrackingStartReader,
      ) => new ListScoreHistory(repositories, clock, trackingStart),
      inject: [SCORE_REPOSITORIES, CLOCK, TRACKING_START_READER],
    },
  ],
})
export class ScoreModule {}
