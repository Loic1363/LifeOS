import {
  calendarEventInputSchema,
  calendarInputSchema,
  type ApiErrorIssue,
  type AutomaticSource,
  type AutomaticSourceKey,
  type Calendar,
  type CalendarDateText,
  type CalendarEvent,
  type CalendarEventInput,
  type DayMark,
  type Occurrence,
  type Plan,
  type PlanOccurrence,
  type PlanPeriod,
  type Recurrence,
} from "@lifeos/contracts";
import { addDays, addMonths, daysBetween } from "../src/data";

const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;
const SERIES_LIMIT = 800;

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

const NOT_FOUND: Answer = {
  status: 404,
  body: {
    error: {
      code: "not_found",
      message: "The requested resource does not exist",
      issues: [],
    },
  },
};

const DEFAULT_CALENDAR_KEPT: Answer = {
  status: 409,
  body: {
    error: {
      code: "conflict",
      message: "The default calendar cannot be deleted",
      issues: [],
    },
  },
};

const NO_CONTENT: Answer = { status: 204, body: undefined };

const EVERY_SOURCE = {
  belgianHolidays: true,
  runs: true,
  outings: true,
  workouts: true,
};

export function defaultCalendars(): Calendar[] {
  return [
    {
      id: 1,
      name: "My calendar",
      color: "sleep",
      visible: true,
      isDefault: true,
      sources: EVERY_SOURCE,
      eventCount: 0,
    },
    {
      id: 2,
      name: "Professional",
      color: "drinks",
      visible: true,
      isDefault: false,
      sources: EVERY_SOURCE,
      eventCount: 0,
    },
  ];
}

export function automaticSources(): AutomaticSource[] {
  return [
    { key: "belgianHolidays", name: "Belgian holidays", color: "neutral" },
    { key: "runs", name: "Runs", color: "activity" },
    { key: "outings", name: "Outings", color: "social" },
    { key: "workouts", name: "Workouts", color: "gym" },
  ];
}

export function automaticOccurrence(
  source: AutomaticSourceKey,
  title: string,
  startDate: CalendarDateText,
  overrides: Partial<Occurrence> = {},
): Occurrence {
  const kinds = {
    belgianHolidays: "holiday",
    runs: "run",
    outings: "outing",
    workouts: "workout",
  } as const;
  return {
    key: `${source}-${startDate}-${title}`,
    kind: kinds[source],
    calendarId: null,
    source,
    eventId: null,
    title,
    allDay: true,
    startDate,
    startTime: null,
    endDate: startDate,
    endTime: null,
    recurring: false,
    run: null,
    plan: null,
    ...overrides,
  };
}

export function routineOccurrence(
  plan: PlanOccurrence,
  overrides: Partial<Occurrence> = {},
): Occurrence {
  return {
    key: `plan-${String(plan.planId)}@${plan.dueOn}`,
    kind: "plan",
    calendarId: null,
    source: null,
    eventId: null,
    title: plan.title,
    allDay: plan.startTime === null,
    startDate: plan.shownOn,
    startTime: plan.startTime,
    endDate: plan.shownOn,
    endTime: plan.startTime === null ? null : plan.endTime,
    recurring: false,
    run: null,
    plan,
    ...overrides,
  };
}

function hasItsDay(occurrence: PlanOccurrence): boolean {
  return (
    !occurrence.onAnyDay ||
    (occurrence.state !== "planned" && occurrence.state !== "postponed")
  );
}

function seriesDate(
  start: CalendarDateText,
  recurrence: Recurrence,
  index: number,
): CalendarDateText {
  const step = index * recurrence.interval;
  switch (recurrence.frequency) {
    case "daily":
      return addDays(start, step);
    case "weekly":
      return addDays(start, step * DAYS_PER_WEEK);
    case "monthly":
      return addMonths(start, step);
    case "yearly":
      return addMonths(start, step * MONTHS_PER_YEAR);
  }
}

function startDatesOf(
  event: CalendarEvent,
  to: CalendarDateText,
): readonly CalendarDateText[] {
  const { recurrence } = event;
  if (recurrence === null) {
    return [event.startDate];
  }
  const last =
    recurrence.until !== null && recurrence.until < to ? recurrence.until : to;
  const dates: CalendarDateText[] = [];
  for (let index = 0; index < SERIES_LIMIT; index += 1) {
    const date = seriesDate(event.startDate, recurrence, index);
    if (date > last) {
      break;
    }
    dates.push(date);
  }
  return dates;
}

function occurrencesOf(
  event: CalendarEvent,
  to: CalendarDateText,
): readonly Occurrence[] {
  const span = daysBetween(event.startDate, event.endDate);
  return startDatesOf(event, to).map((startDate) => ({
    key: `event-${String(event.id)}@${startDate}`,
    kind: "event",
    calendarId: event.calendarId,
    source: null,
    eventId: event.id,
    title: event.title,
    allDay: event.allDay,
    startDate,
    startTime: event.startTime,
    endDate: addDays(startDate, span),
    endTime: event.endTime,
    recurring: event.recurrence !== null,
    run: null,
    plan: null,
  }));
}

export class FakeCalendarApi {
  calendars: Calendar[] = defaultCalendars();
  events: CalendarEvent[] = [];
  automaticOccurrences: Occurrence[] = [];
  routines: PlanOccurrence[] = [];
  periods: PlanPeriod[] = [];
  dayMarks: DayMark[] = [];
  routinesOf: () => readonly Plan[] = () => [];
  settledRoutines: () => readonly PlanOccurrence[] = () => [];
  private refusal: readonly ApiErrorIssue[] | null = null;
  private nextCalendarId = 3;
  private nextEventId = 1;

  addEvent(input: CalendarEventInput): CalendarEvent {
    const event = {
      id: this.nextEventId,
      ...calendarEventInputSchema.parse(input),
    };
    this.nextEventId += 1;
    this.events.push(event);
    return event;
  }

  refuseNextSave(issues: readonly ApiErrorIssue[]): void {
    this.refusal = issues;
  }

  route(
    method: string,
    path: string,
    query: URLSearchParams,
    body: unknown,
  ): Answer | null {
    if (!path.startsWith("/calendar/")) {
      return null;
    }
    if (method !== "GET" && method !== "DELETE" && this.refusal !== null) {
      const issues = this.refusal;
      this.refusal = null;
      return {
        status: 400,
        body: {
          error: {
            code: "validation_failed",
            message: "The request is invalid",
            issues,
          },
        },
      };
    }
    const [, , resource = "", identifier] = path.split("/");
    if (resource === "calendars") {
      return this.calendarRoute(method, identifier, body);
    }
    if (resource === "occurrences" && method === "GET") {
      return this.occurrencesRoute(
        query.get("from") ?? "",
        query.get("to") ?? "",
      );
    }
    if (resource === "events") {
      return this.eventRoute(method, identifier, body);
    }
    if (resource === "day-marks" && method === "GET") {
      const from = query.get("from") ?? "";
      const to = query.get("to") ?? "";
      return {
        status: 200,
        body: {
          country: "BE",
          from,
          to,
          days: this.dayMarks.filter(({ date }) => date >= from && date <= to),
        },
      };
    }
    return NOT_FOUND;
  }

  private withCounts(): Calendar[] {
    return this.calendars.map((calendar) => ({
      ...calendar,
      eventCount: this.events.filter(
        (event) => event.calendarId === calendar.id,
      ).length,
    }));
  }

  private calendarRoute(
    method: string,
    identifier: string | undefined,
    body: unknown,
  ): Answer {
    if (identifier === undefined) {
      if (method === "GET") {
        return {
          status: 200,
          body: { calendars: this.withCounts(), sources: automaticSources() },
        };
      }
      const added = {
        id: this.nextCalendarId,
        ...calendarInputSchema.parse(body),
        isDefault: false,
        eventCount: 0,
      };
      this.nextCalendarId += 1;
      this.calendars.push(added);
      return { status: 201, body: added };
    }
    const id = Number(identifier);
    const stored = this.calendars.find((calendar) => calendar.id === id);
    if (stored === undefined) {
      return NOT_FOUND;
    }
    if (method === "DELETE") {
      if (stored.isDefault) {
        return DEFAULT_CALENDAR_KEPT;
      }
      this.calendars = this.calendars.filter((calendar) => calendar.id !== id);
      this.events = this.events.filter((event) => event.calendarId !== id);
      return NO_CONTENT;
    }
    const fields = calendarInputSchema.parse(body);
    this.calendars = this.calendars.map((calendar) =>
      calendar.id === id ? { ...calendar, ...fields } : calendar,
    );
    return {
      status: 200,
      body: this.withCounts().find((calendar) => calendar.id === id),
    };
  }

  private occurrencesRoute(from: string, to: string): Answer {
    const shown = this.calendars.filter((calendar) => calendar.visible);
    const visibleCalendars = new Set(shown.map((calendar) => calendar.id));
    const includes = (source: AutomaticSourceKey): boolean =>
      shown.some((calendar) => calendar.sources[source]);
    const occurrences = [
      ...this.events
        .filter((event) => visibleCalendars.has(event.calendarId))
        .flatMap((event) => occurrencesOf(event, to)),
      ...this.automaticOccurrences.filter(
        (occurrence) =>
          occurrence.source !== null && includes(occurrence.source),
      ),
      ...this.shownRoutines().map((routine) => routineOccurrence(routine)),
    ]
      .filter(
        (occurrence) =>
          occurrence.startDate <= to && occurrence.endDate >= from,
      )
      .sort(
        (left, right) =>
          left.startDate.localeCompare(right.startDate) ||
          Number(right.allDay) - Number(left.allDay) ||
          (left.startTime ?? "").localeCompare(right.startTime ?? "") ||
          left.title.localeCompare(right.title),
      );
    const periods = [
      ...this.periods,
      ...this.livePlans().flatMap((plan) =>
        plan.period === null ? [] : [plan.period],
      ),
    ].filter((period) => period.from <= to && period.to >= from);
    return { status: 200, body: { from, to, occurrences, periods } };
  }

  private livePlans(): readonly Plan[] {
    return this.routinesOf().filter((plan) => plan.status !== "archived");
  }

  private shownRoutines(): readonly PlanOccurrence[] {
    const live = this.livePlans();
    const settled = this.settledRoutines().filter((occurrence) =>
      live.some((plan) => plan.id === occurrence.planId),
    );
    const open = live.flatMap((plan) =>
      plan.next === null ||
      settled.some(
        (occurrence) =>
          occurrence.planId === plan.id &&
          occurrence.dueOn === plan.next?.dueOn,
      )
        ? []
        : [plan.next],
    );
    return [...this.routines, ...settled, ...open].filter(hasItsDay);
  }

  private eventRoute(
    method: string,
    identifier: string | undefined,
    body: unknown,
  ): Answer {
    if (identifier === undefined) {
      return {
        status: 201,
        body: this.addEvent(body as CalendarEventInput),
      };
    }
    const id = Number(identifier);
    const stored = this.events.find((event) => event.id === id);
    if (stored === undefined) {
      return NOT_FOUND;
    }
    if (method === "GET") {
      return { status: 200, body: stored };
    }
    if (method === "DELETE") {
      this.events = this.events.filter((event) => event.id !== id);
      return NO_CONTENT;
    }
    const replaced = { id, ...calendarEventInputSchema.parse(body) };
    this.events = this.events.map((event) =>
      event.id === id ? replaced : event,
    );
    return { status: 200, body: replaced };
  }
}
