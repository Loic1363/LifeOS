import {
  AUTOMATIC_SOURCES as CONTRACT_AUTOMATIC_SOURCES,
  DAY_MARKS_RANGE_MAX_DAYS,
  HOLIDAY_COUNTRIES as CONTRACT_HOLIDAY_COUNTRIES,
  PUBLIC_DAY_KEYS,
  CALENDAR_COLORS as CONTRACT_CALENDAR_COLORS,
  CALENDAR_NAME_MAX_LENGTH as CONTRACT_CALENDAR_NAME_MAX_LENGTH,
  CALENDAR_NAME_MIN_LENGTH as CONTRACT_CALENDAR_NAME_MIN_LENGTH,
  EVENT_MAX_SPAN_DAYS as CONTRACT_EVENT_MAX_SPAN_DAYS,
  EVERY_SOURCE_INCLUDED as CONTRACT_EVERY_SOURCE_INCLUDED,
  EVENT_NOTES_MAX_LENGTH as CONTRACT_EVENT_NOTES_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH as CONTRACT_EVENT_TITLE_MAX_LENGTH,
  EVENT_TITLE_MIN_LENGTH as CONTRACT_EVENT_TITLE_MIN_LENGTH,
  OCCURRENCE_KINDS as CONTRACT_OCCURRENCE_KINDS,
  OCCURRENCE_RANGE_MAX_DAYS as CONTRACT_OCCURRENCE_RANGE_MAX_DAYS,
  RECURRENCE_FREQUENCIES as CONTRACT_RECURRENCE_FREQUENCIES,
  RECURRENCE_INTERVAL_MAX as CONTRACT_RECURRENCE_INTERVAL_MAX,
  RECURRENCE_INTERVAL_MIN as CONTRACT_RECURRENCE_INTERVAL_MIN,
  calendarInputSchema,
  calendarSourcesSchema,
  occurrenceSchema,
  occurrencesResponseSchema,
  planPeriodSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  ONCE_A_WEEK,
  samplePlan,
  timelineOf,
} from "../../test/plan-samples.js";
import { OCCURRENCE_RANGE_MAX_DAYS } from "../application/calendars/list-occurrences.js";
import { unsafeCalendarDate } from "../domain/calendar/calendar-date.js";
import {
  belgianHolidays,
  holidayOccurrence,
} from "../domain/calendars/belgian-holidays.js";
import {
  AUTOMATIC_SOURCES,
  AUTOMATIC_SOURCE_KEYS,
  EVERY_SOURCE_INCLUDED,
  NO_SOURCE_INCLUDED,
} from "../domain/calendars/automatic-sources.js";
import { CALENDAR_COLORS } from "../domain/calendars/calendar-color.js";
import {
  EVENT_MAX_SPAN_DAYS,
  EVENT_NOTES_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
  EVENT_TITLE_MIN_LENGTH,
} from "../domain/calendars/event.js";
import { OCCURRENCE_KINDS } from "../domain/calendars/occurrence.js";
import {
  HOLIDAY_COUNTRIES,
  publicDaysOf,
} from "../domain/calendars/public-days.js";
import { planCalendarOccurrence } from "../domain/calendars/plan-occurrences.js";
import {
  RECURRENCE_FREQUENCIES,
  RECURRENCE_INTERVAL_MAX,
  RECURRENCE_INTERVAL_MIN,
} from "../domain/calendars/recurrence.js";
import {
  CALENDAR_NAME_MAX_LENGTH,
  CALENDAR_NAME_MIN_LENGTH,
} from "../domain/calendars/user-calendar.js";
import type { OccurrenceStanding } from "../domain/plans/occurrence-actions.js";
import type { Plan } from "../domain/plans/plan.js";
import { periodsOf } from "../domain/plans/plan-periods.js";
import { toOccurrencesResponse } from "./calendars/calendar-response.js";

const TUESDAY = unsafeCalendarDate(2026, 12, 1);
const NO_ACTION = { actions: [], doneWithin: null, postponeWithin: null };

function firstStandingOf(plan: Plan): OccurrenceStanding {
  const [occurrence] = timelineOf({ plan, today: "2026-12-01" });
  if (occurrence === undefined) {
    throw new Error("The sample plan has no occurrence");
  }
  return { plan, occurrence, limits: NO_ACTION };
}

describe("the calendar rules of the contracts and of the API", () => {
  it("agree on the colours and the automatic sources", () => {
    expect(CONTRACT_CALENDAR_COLORS).toEqual(CALENDAR_COLORS);
    expect(CONTRACT_AUTOMATIC_SOURCES).toEqual(AUTOMATIC_SOURCE_KEYS);
  });

  it("know four automatic sources, and the routines are none of them", () => {
    const keys = ["belgianHolidays", "runs", "outings", "workouts"];

    expect(CONTRACT_AUTOMATIC_SOURCES).toEqual(keys);
    expect(AUTOMATIC_SOURCES.map((source) => source.key)).toEqual(keys);
    expect(Object.keys(calendarSourcesSchema.shape)).toEqual(keys);
    expect(Object.keys(NO_SOURCE_INCLUDED)).toEqual(keys);
    expect(
      calendarSourcesSchema.safeParse({ ...EVERY_SOURCE_INCLUDED, plans: true })
        .success,
    ).toBe(false);
  });

  it("agree that a new calendar includes every source", () => {
    expect(CONTRACT_EVERY_SOURCE_INCLUDED).toEqual(EVERY_SOURCE_INCLUDED);
    expect(
      calendarInputSchema.parse({ name: "Work", color: "drinks" }).sources,
    ).toEqual(EVERY_SOURCE_INCLUDED);
  });

  it("agree on the bounds of calendars and events", () => {
    expect(CONTRACT_CALENDAR_NAME_MIN_LENGTH).toBe(CALENDAR_NAME_MIN_LENGTH);
    expect(CONTRACT_CALENDAR_NAME_MAX_LENGTH).toBe(CALENDAR_NAME_MAX_LENGTH);
    expect(CONTRACT_EVENT_TITLE_MIN_LENGTH).toBe(EVENT_TITLE_MIN_LENGTH);
    expect(CONTRACT_EVENT_TITLE_MAX_LENGTH).toBe(EVENT_TITLE_MAX_LENGTH);
    expect(CONTRACT_EVENT_NOTES_MAX_LENGTH).toBe(EVENT_NOTES_MAX_LENGTH);
    expect(CONTRACT_EVENT_MAX_SPAN_DAYS).toBe(EVENT_MAX_SPAN_DAYS);
  });

  it("agree on the recurrence", () => {
    expect(CONTRACT_RECURRENCE_FREQUENCIES).toEqual(RECURRENCE_FREQUENCIES);
    expect(CONTRACT_RECURRENCE_INTERVAL_MIN).toBe(RECURRENCE_INTERVAL_MIN);
    expect(CONTRACT_RECURRENCE_INTERVAL_MAX).toBe(RECURRENCE_INTERVAL_MAX);
  });

  it("agree on the occurrences", () => {
    expect(CONTRACT_OCCURRENCE_KINDS).toEqual(OCCURRENCE_KINDS);
    expect(CONTRACT_OCCURRENCE_RANGE_MAX_DAYS).toBe(OCCURRENCE_RANGE_MAX_DAYS);
  });

  it("agree on the countries, the public days and the range of the day marks", () => {
    expect(CONTRACT_HOLIDAY_COUNTRIES).toEqual(HOLIDAY_COUNTRIES);
    expect(publicDaysOf("BE", 2026).map(({ key }) => key)).toEqual(
      PUBLIC_DAY_KEYS,
    );
    expect(DAY_MARKS_RANGE_MAX_DAYS).toBe(OCCURRENCE_RANGE_MAX_DAYS);
  });

  it("carry the same fields in an occurrence", () => {
    const [newYear] = belgianHolidays(2026);
    if (newYear === undefined) {
      throw new Error("A year has holidays");
    }
    const day = unsafeCalendarDate(2026, 1, 1);
    const [answered] = toOccurrencesResponse({
      from: day,
      to: day,
      occurrences: [holidayOccurrence(newYear)],
      periods: [],
    }).occurrences;

    expect(Object.keys(answered ?? {}).sort()).toEqual(
      Object.keys(occurrenceSchema.shape).sort(),
    );
  });

  it("list a routine as a plan, under no source and no calendar", () => {
    const occurrence = planCalendarOccurrence(firstStandingOf(samplePlan()));
    const answer = toOccurrencesResponse({
      from: TUESDAY,
      to: TUESDAY,
      occurrences: [occurrence],
      periods: [],
    });

    expect(occurrence).toMatchObject({
      kind: "plan",
      source: null,
      calendarId: null,
      eventId: null,
    });
    expect(answer.occurrences).toMatchObject([
      {
        key: "plan-1@2026-12-01",
        kind: "plan",
        source: null,
        calendarId: null,
        plan: { planId: 1, dueOn: "2026-12-01", onAnyDay: false },
      },
    ]);
    expect(occurrencesResponseSchema.parse(answer)).toEqual(answer);
  });

  it("carry the periods of the routines beside the occurrences", () => {
    const plan = samplePlan({ rhythm: ONCE_A_WEEK });
    const [period] = periodsOf({
      plan,
      timeline: timelineOf({ plan, today: "2026-12-01" }),
    });
    if (period === undefined) {
      throw new Error("A frequency has a period");
    }
    const answer = toOccurrencesResponse({
      from: TUESDAY,
      to: TUESDAY,
      occurrences: [],
      periods: [{ period, toActOn: firstStandingOf(plan) }],
    });

    expect(Object.keys(answer).sort()).toEqual(
      Object.keys(occurrencesResponseSchema.shape).sort(),
    );
    expect(Object.keys(answer.periods[0] ?? {}).sort()).toEqual(
      Object.keys(planPeriodSchema.shape).sort(),
    );
    expect(answer.periods).toMatchObject([
      {
        planId: 1,
        from: "2026-12-01",
        to: "2026-12-06",
        unit: "times",
        target: 1,
        standing: "open",
        toActOn: { onAnyDay: true },
      },
    ]);
    expect(occurrencesResponseSchema.parse(answer)).toEqual(answer);
  });
});
