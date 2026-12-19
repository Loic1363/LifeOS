import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import {
  GARMIN_RECORD_REPOSITORY,
  type GarminRecordRepository,
} from "../../application/garmin/garmin-record-repository.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
import {
  GYM_REPOSITORY,
  type GymRepository,
} from "../../application/gym/gym-repository.js";
import { GetAreaInsights } from "../../application/insights/get-area-insights.js";
import { ChooseLanguage } from "../../application/settings/choose-language.js";
import {
  SETTINGS_REPOSITORY,
  type SettingsRepository,
} from "../../application/settings/settings-repository.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { InsightsController } from "./insights.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [InsightsController],
  providers: [
    {
      provide: ChooseLanguage,
      useFactory: (settings: SettingsRepository) =>
        new ChooseLanguage(settings),
      inject: [SETTINGS_REPOSITORY],
    },
    {
      provide: GetAreaInsights,
      useFactory: (
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        goals: GoalsRepository,
        gym: GymRepository,
        clock: Clock,
      ) => new GetAreaInsights({ dayLogs, garminRecords, goals, gym }, clock),
      inject: [
        DAY_LOG_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        GOALS_REPOSITORY,
        GYM_REPOSITORY,
        CLOCK,
      ],
    },
  ],
})
export class InsightsModule {}
