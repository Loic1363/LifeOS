import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import { ListPeople } from "../../application/people/list-people.js";
import { ListPeopleSeen } from "../../application/people/list-people-seen.js";
import {
  PEOPLE_REPOSITORY,
  type PeopleRepository,
} from "../../application/people/people-repository.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { PeopleController } from "./people.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [PeopleController],
  providers: [
    {
      provide: ListPeople,
      useFactory: (people: PeopleRepository) => new ListPeople(people),
      inject: [PEOPLE_REPOSITORY],
    },
    {
      provide: ListPeopleSeen,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new ListPeopleSeen(dayLogs, clock),
      inject: [DAY_LOG_REPOSITORY, CLOCK],
    },
  ],
})
export class PeopleModule {}
