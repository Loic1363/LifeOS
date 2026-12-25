import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  TRACKING_START_READER,
  type TrackingStartReader,
} from "../../application/fresh-start/tracking-start-reader.js";
import {
  PEOPLE_REPOSITORY,
  type PeopleRepository,
} from "../../application/people/people-repository.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";
import { GetSocialOverview } from "../../application/social/get-social-overview.js";
import { ClockModule } from "../clock/clock.module.js";
import { PlanTimelinesModule } from "../plans/plan-timelines.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import {
  SCORE_REPOSITORIES,
  scoreRepositoriesProvider,
} from "../score/score-repositories.provider.js";
import { SocialController } from "./social.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule, PlanTimelinesModule],
  controllers: [SocialController],
  providers: [
    scoreRepositoriesProvider,
    {
      provide: GetSocialOverview,
      useFactory: (
        repositories: ScoreRepositories,
        people: PeopleRepository,
        clock: Clock,
        trackingStart: TrackingStartReader,
      ) =>
        new GetSocialOverview(
          { ...repositories, people },
          clock,
          trackingStart,
        ),
      inject: [
        SCORE_REPOSITORIES,
        PEOPLE_REPOSITORY,
        CLOCK,
        TRACKING_START_READER,
      ],
    },
  ],
})
export class SocialModule {}
