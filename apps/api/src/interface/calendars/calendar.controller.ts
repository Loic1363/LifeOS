import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type {
  Calendar,
  CalendarEvent,
  CalendarEventFields,
  CalendarFields,
  CalendarsResponse,
  DayMarksQuery,
  DayMarksResponse,
  OccurrencesQuery,
  OccurrencesResponse,
  RecordIdPath,
} from "@lifeos/contracts";
import { ListDayMarks } from "../../application/calendars/list-day-marks.js";
import { ListOccurrences } from "../../application/calendars/list-occurrences.js";
import { ManageCalendarEvents } from "../../application/calendars/manage-calendar-events.js";
import { ManageCalendars } from "../../application/calendars/manage-calendars.js";
import {
  calendarEventInputPipe,
  calendarInputPipe,
  dayMarksQueryPipe,
  occurrencesQueryPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import {
  toCalendarDraft,
  toCalendarResponse,
  toCalendarsResponse,
  toDayMarksResponse,
  toEventDraft,
  toEventResponse,
  toOccurrencesResponse,
} from "./calendar-response.js";

function found<Item>(item: Item | null): Item {
  if (item === null) {
    throw new NotFoundException();
  }
  return item;
}

export const DEFAULT_CALENDAR_KEPT_MESSAGE =
  "The default calendar cannot be deleted";

function removed(done: boolean): void {
  if (!done) {
    throw new NotFoundException();
  }
}

@Controller("calendar")
export class CalendarController {
  constructor(
    @Inject(ManageCalendars) private readonly calendars: ManageCalendars,
    @Inject(ManageCalendarEvents)
    private readonly events: ManageCalendarEvents,
    @Inject(ListOccurrences) private readonly listOccurrences: ListOccurrences,
    @Inject(ListDayMarks) private readonly listDayMarks: ListDayMarks,
  ) {}

  @Get("calendars")
  async list(): Promise<CalendarsResponse> {
    return toCalendarsResponse(await this.calendars.list());
  }

  @Post("calendars")
  async add(
    @Body(calendarInputPipe) fields: CalendarFields,
  ): Promise<Calendar> {
    return toCalendarResponse(
      await this.calendars.add(toCalendarDraft(fields)),
    );
  }

  @Put("calendars/:id")
  async update(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(calendarInputPipe) fields: CalendarFields,
  ): Promise<Calendar> {
    return toCalendarResponse(
      found(
        await this.calendars.update(Number(path.id), toCalendarDraft(fields)),
      ),
    );
  }

  @Delete("calendars/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param(recordIdPathPipe) path: RecordIdPath): Promise<void> {
    const removal = await this.calendars.remove(Number(path.id));
    if (removal === "default") {
      throw new ConflictException(DEFAULT_CALENDAR_KEPT_MESSAGE);
    }
    removed(removal === "removed");
  }

  @Get("occurrences")
  async occurrences(
    @Query(occurrencesQueryPipe) query: OccurrencesQuery,
  ): Promise<OccurrencesResponse> {
    return toOccurrencesResponse(
      await this.listOccurrences.execute(query.from, query.to),
    );
  }

  @Get("day-marks")
  async dayMarks(
    @Query(dayMarksQueryPipe) query: DayMarksQuery,
  ): Promise<DayMarksResponse> {
    return toDayMarksResponse(
      await this.listDayMarks.execute(query.from, query.to),
    );
  }

  @Get("events/:id")
  async getEvent(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<CalendarEvent> {
    return toEventResponse(found(await this.events.find(Number(path.id))));
  }

  @Post("events")
  async addEvent(
    @Body(calendarEventInputPipe) fields: CalendarEventFields,
  ): Promise<CalendarEvent> {
    return toEventResponse(await this.events.add(toEventDraft(fields)));
  }

  @Put("events/:id")
  async updateEvent(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(calendarEventInputPipe) fields: CalendarEventFields,
  ): Promise<CalendarEvent> {
    return toEventResponse(
      found(await this.events.update(Number(path.id), toEventDraft(fields))),
    );
  }

  @Delete("events/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeEvent(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.events.remove(Number(path.id)));
  }
}
