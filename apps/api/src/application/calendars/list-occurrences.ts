import {
  type CalendarDate,
  compareCalendarDates,
  daysBetween,
  previousDay,
} from "../../domain/calendar/calendar-date.js";
import { sourcesShownBy } from "../../domain/calendars/automatic-sources.js";
import {
  belgianHolidaysBetween,
  holidayOccurrence,
} from "../../domain/calendars/belgian-holidays.js";
import { eventOccurrences } from "../../domain/calendars/event-occurrences.js";
import {
  type Occurrence,
  occurrencesWithin,
} from "../../domain/calendars/occurrence.js";
import { outingOccurrences } from "../../domain/calendars/outing-occurrences.js";
import { runOccurrence } from "../../domain/calendars/run-occurrences.js";
import { workoutOccurrence } from "../../domain/calendars/workout-occurrences.js";
import { requireCalendarDate } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";
import { routineNamesOf, workoutViews } from "../gym/gym-views.js";
import { invalidInput } from "../invalid-input-error.js";
import type { CalendarEventRepository } from "./calendar-event-repository.js";
import type { CalendarRepository } from "./calendar-repository.js";

export const OCCURRENCE_RANGE_MAX_DAYS = 400;

export interface OccurrenceList {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly occurrences: readonly Occurrence[];
}

function requireOccurrenceRange(
  fromText: string,
  toText: string,
): { from: CalendarDate; to: CalendarDate } {
  const from = requireCalendarDate(fromText, ["from"]);
  const to = requireCalendarDate(toText, ["to"]);
  if (compareCalendarDates(from, to) > 0) {
    throw invalidInput(["to"], "must not be before from");
  }
  if (daysBetween(from, to) + 1 > OCCURRENCE_RANGE_MAX_DAYS) {
    throw invalidInput(
      ["to"],
      `the range must cover at most ${String(OCCURRENCE_RANGE_MAX_DAYS)} days`,
    );
  }
  return { from, to };
}

function present<Item>(items: readonly (Item | null)[]): readonly Item[] {
  return items.filter((item): item is Item => item !== null);
}

export class ListOccurrences {
  constructor(
    private readonly calendars: CalendarRepository,
    private readonly events: CalendarEventRepository,
    private readonly dayLogs: DayLogRepository,
    private readonly garminRecords: GarminRecordRepository,
    private readonly gym: GymRepository,
  ) {}

  async execute(fromText: string, toText: string): Promise<OccurrenceList> {
    const { from, to } = requireOccurrenceRange(fromText, toText);
    const calendars = await this.calendars.list();
    const shown = sourcesShownBy(calendars);
    const visibleCalendarIds = calendars
      .filter((calendar) => calendar.visible)
      .map((calendar) => calendar.id);
    const dayBefore = previousDay(from);
    const [events, days, activities, workouts, routines] = await Promise.all([
      this.events.findPossiblyBetween(from, to, visibleCalendarIds),
      shown.outings ? this.dayLogs.findRange(dayBefore, to) : [],
      shown.runs ? this.garminRecords.findActivities(dayBefore, to) : [],
      shown.workouts ? this.gym.findWorkoutsBetween(dayBefore, to) : [],
      shown.workouts ? this.gym.listRoutines() : [],
    ]);
    const holidays = shown.belgianHolidays
      ? belgianHolidaysBetween(from, to)
      : [];
    return {
      from,
      to,
      occurrences: occurrencesWithin(
        [
          ...events.flatMap((event) => eventOccurrences(event, from, to)),
          ...holidays.map(holidayOccurrence),
          ...days.flatMap(outingOccurrences),
          ...present(activities.map(runOccurrence)),
          ...workoutViews(workouts, routineNamesOf(routines)).map(
            ({ workout, routineName }) =>
              workoutOccurrence(workout, routineName),
          ),
        ],
        from,
        to,
      ),
    };
  }
}
