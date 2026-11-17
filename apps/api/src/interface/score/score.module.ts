import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import { GetScore } from "../../application/score/get-score.js";
import { ListScoreHistory } from "../../application/score/list-score-history.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { ScoreController } from "./score.controller.js";
import {
  SCORE_REPOSITORIES,
  scoreRepositoriesProvider,
} from "./score-repositories.provider.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [ScoreController],
  providers: [
    scoreRepositoriesProvider,
    {
      provide: GetScore,
      useFactory: (repositories: ScoreRepositories, clock: Clock) =>
        new GetScore(repositories, clock),
      inject: [SCORE_REPOSITORIES, CLOCK],
    },
    {
      provide: ListScoreHistory,
      useFactory: (repositories: ScoreRepositories, clock: Clock) =>
        new ListScoreHistory(repositories, clock),
      inject: [SCORE_REPOSITORIES, CLOCK],
    },
  ],
})
export class ScoreModule {}
