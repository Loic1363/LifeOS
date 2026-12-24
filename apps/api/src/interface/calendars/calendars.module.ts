import { Module } from "@nestjs/common";
import {
  CALENDAR_EVENT_REPOSITORY,
  type CalendarEventRepository,
} from "../../application/calendars/calendar-event-repository.js";
import {
  CALENDAR_REPOSITORY,
  type CalendarRepository,
} from "../../application/calendars/calendar-repository.js";
import { ListDayMarks } from "../../application/calendars/list-day-marks.js";
import { ListOccurrences } from "../../application/calendars/list-occurrences.js";
import { ManageCalendarEvents } from "../../application/calendars/manage-calendar-events.js";
import { ManageCalendars } from "../../application/calendars/manage-calendars.js";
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
import { CLOCK, type Clock } from "../../application/clock.js";
import { PlanTimelines } from "../../application/plans/plan-timelines.js";
import { ClockModule } from "../clock/clock.module.js";
import { PlanTimelinesModule } from "../plans/plan-timelines.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { CalendarController } from "./calendar.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule, PlanTimelinesModule],
  controllers: [CalendarController],
  providers: [
    {
      provide: ManageCalendars,
      useFactory: (calendars: CalendarRepository) =>
        new ManageCalendars(calendars),
      inject: [CALENDAR_REPOSITORY],
    },
    {
      provide: ManageCalendarEvents,
      useFactory: (
        events: CalendarEventRepository,
        calendars: CalendarRepository,
      ) => new ManageCalendarEvents(events, calendars),
      inject: [CALENDAR_EVENT_REPOSITORY, CALENDAR_REPOSITORY],
    },
    {
      provide: ListDayMarks,
      useFactory: (
        calendars: CalendarRepository,
        events: CalendarEventRepository,
        dayLogs: DayLogRepository,
      ) => new ListDayMarks(calendars, events, dayLogs),
      inject: [
        CALENDAR_REPOSITORY,
        CALENDAR_EVENT_REPOSITORY,
        DAY_LOG_REPOSITORY,
      ],
    },
    {
      provide: ListOccurrences,
      useFactory: (
        calendars: CalendarRepository,
        events: CalendarEventRepository,
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        gym: GymRepository,
        plans: PlanTimelines,
        clock: Clock,
      ) =>
        new ListOccurrences(
          calendars,
          events,
          dayLogs,
          garminRecords,
          gym,
          plans,
          clock,
        ),
      inject: [
        CALENDAR_REPOSITORY,
        CALENDAR_EVENT_REPOSITORY,
        DAY_LOG_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        GYM_REPOSITORY,
        PlanTimelines,
        CLOCK,
      ],
    },
  ],
})
export class CalendarsModule {}
