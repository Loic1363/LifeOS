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
  GYM_REPOSITORY,
  type GymRepository,
} from "../../application/gym/gym-repository.js";
import { GetRecords } from "../../application/records/get-records.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { RecordsController } from "./records.controller.js";

import {
  TRACKING_START_READER,
  type TrackingStartReader,
} from "../../application/fresh-start/tracking-start-reader.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [RecordsController],
  providers: [
    {
      provide: GetRecords,
      useFactory: (
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        gym: GymRepository,
        clock: Clock,
        trackingStart: TrackingStartReader,
      ) => new GetRecords(dayLogs, garminRecords, gym, clock, trackingStart),
      inject: [
        DAY_LOG_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        GYM_REPOSITORY,
        CLOCK,
        TRACKING_START_READER,
      ],
    },
  ],
})
export class RecordsModule {}
