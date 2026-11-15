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
import { GetRecords } from "../../application/records/get-records.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { RecordsController } from "./records.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [RecordsController],
  providers: [
    {
      provide: GetRecords,
      useFactory: (
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        clock: Clock,
      ) => new GetRecords(dayLogs, garminRecords, clock),
      inject: [DAY_LOG_REPOSITORY, GARMIN_RECORD_REPOSITORY, CLOCK],
    },
  ],
})
export class RecordsModule {}
