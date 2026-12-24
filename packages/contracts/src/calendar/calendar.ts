import { z } from "zod";
import { calendarDateSchema, timeOfDaySchema } from "../common/calendar.js";
import { planOccurrenceSchema, planPeriodSchema } from "../plans/plans.js";

export const CALENDAR_COLORS = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "social",
  "neutral",
] as const;
export const SOURCE_COLORS = [...CALENDAR_COLORS, "gym"] as const;
export const AUTOMATIC_SOURCES = [
  "belgianHolidays",
  "runs",
  "outings",
  "workouts",
] as const;
export const CALENDAR_NAME_MIN_LENGTH = 1;
export const CALENDAR_NAME_MAX_LENGTH = 40;
export const EVENT_TITLE_MIN_LENGTH = 1;
export const EVENT_TITLE_MAX_LENGTH = 120;
export const EVENT_NOTES_MAX_LENGTH = 2000;
export const EVENT_MAX_SPAN_DAYS = 31;
export const RECURRENCE_FREQUENCIES = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
] as const;
export const RECURRENCE_INTERVAL_MIN = 1;
export const RECURRENCE_INTERVAL_MAX = 99;
export const OCCURRENCE_RANGE_MAX_DAYS = 400;
export const OCCURRENCE_KINDS = [
  "event",
  "holiday",
  "run",
  "outing",
  "workout",
  "plan",
] as const;
export const RECORD_ID_PATTERN = /^[1-9]\d{0,8}$/;

const recordIdSchema = z.int().min(1);
const nullableNonNegative = z.number().min(0).nullable();

export const calendarColorSchema = z.enum(CALENDAR_COLORS);
export const sourceColorSchema = z.enum(SOURCE_COLORS);
export const automaticSourceKeySchema = z.enum(AUTOMATIC_SOURCES);
export const recurrenceFrequencySchema = z.enum(RECURRENCE_FREQUENCIES);
export const occurrenceKindSchema = z.enum(OCCURRENCE_KINDS);

export const calendarNameSchema = z
  .string()
  .min(CALENDAR_NAME_MIN_LENGTH)
  .max(CALENDAR_NAME_MAX_LENGTH);

export const calendarSourcesSchema = z.strictObject({
  belgianHolidays: z.boolean(),
  runs: z.boolean(),
  outings: z.boolean(),
  workouts: z.boolean(),
});

export const EVERY_SOURCE_INCLUDED: z.infer<typeof calendarSourcesSchema> = {
  belgianHolidays: true,
  runs: true,
  outings: true,
  workouts: true,
};

export const calendarInputSchema = z.strictObject({
  name: calendarNameSchema,
  color: calendarColorSchema,
  visible: z.boolean().default(true),
  sources: calendarSourcesSchema.default(EVERY_SOURCE_INCLUDED),
});

export const calendarSchema = z.strictObject({
  id: recordIdSchema,
  name: calendarNameSchema,
  color: calendarColorSchema,
  visible: z.boolean(),
  isDefault: z.boolean(),
  sources: calendarSourcesSchema,
  eventCount: z.int().min(0),
});

export const automaticSourceSchema = z.strictObject({
  key: automaticSourceKeySchema,
  name: z.string().min(1),
  color: sourceColorSchema,
});

export const calendarsResponseSchema = z.strictObject({
  calendars: z.array(calendarSchema),
  sources: z.array(automaticSourceSchema),
});

export const recordIdPathSchema = z.strictObject({
  id: z.string().regex(RECORD_ID_PATTERN, "must be a positive whole number"),
});

export const recurrenceSchema = z.strictObject({
  frequency: recurrenceFrequencySchema,
  interval: z
    .int()
    .min(RECURRENCE_INTERVAL_MIN)
    .max(RECURRENCE_INTERVAL_MAX)
    .default(RECURRENCE_INTERVAL_MIN),
  until: calendarDateSchema.nullable().default(null),
});

const eventFields = {
  calendarId: recordIdSchema,
  title: z.string().min(EVENT_TITLE_MIN_LENGTH).max(EVENT_TITLE_MAX_LENGTH),
  notes: z.string().max(EVENT_NOTES_MAX_LENGTH).nullable().default(null),
  allDay: z.boolean(),
  dayOff: z.boolean().default(false),
  startDate: calendarDateSchema,
  startTime: timeOfDaySchema.nullable().default(null),
  endDate: calendarDateSchema,
  endTime: timeOfDaySchema.nullable().default(null),
  recurrence: recurrenceSchema.nullable().default(null),
};

export const calendarEventInputSchema = z.strictObject(eventFields);

export const calendarEventSchema = z.strictObject({
  id: recordIdSchema,
  ...eventFields,
});

export const runFiguresSchema = z.strictObject({
  distanceM: nullableNonNegative,
  durationSeconds: nullableNonNegative,
  paceSecondsPerKm: nullableNonNegative,
});

export const occurrenceSchema = z.strictObject({
  key: z.string().min(1),
  kind: occurrenceKindSchema,
  calendarId: recordIdSchema.nullable(),
  source: automaticSourceKeySchema.nullable(),
  eventId: recordIdSchema.nullable(),
  title: z.string(),
  allDay: z.boolean(),
  startDate: calendarDateSchema,
  startTime: timeOfDaySchema.nullable(),
  endDate: calendarDateSchema,
  endTime: timeOfDaySchema.nullable(),
  recurring: z.boolean(),
  run: runFiguresSchema.nullable(),
  plan: planOccurrenceSchema.nullable(),
});

export const occurrencesQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const occurrencesResponseSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  occurrences: z.array(occurrenceSchema),
  periods: z.array(planPeriodSchema),
});

export type CalendarColor = z.infer<typeof calendarColorSchema>;
export type SourceColor = z.infer<typeof sourceColorSchema>;
export type AutomaticSourceKey = z.infer<typeof automaticSourceKeySchema>;
export type RecurrenceFrequency = z.infer<typeof recurrenceFrequencySchema>;
export type OccurrenceKind = z.infer<typeof occurrenceKindSchema>;
export type CalendarInput = z.input<typeof calendarInputSchema>;
export type CalendarFields = z.output<typeof calendarInputSchema>;
export type Calendar = z.infer<typeof calendarSchema>;
export type CalendarSources = z.infer<typeof calendarSourcesSchema>;
export type AutomaticSource = z.infer<typeof automaticSourceSchema>;
export type CalendarsResponse = z.infer<typeof calendarsResponseSchema>;
export type RecordIdPath = z.infer<typeof recordIdPathSchema>;
export type Recurrence = z.output<typeof recurrenceSchema>;
export type RecurrenceInput = z.input<typeof recurrenceSchema>;
export type CalendarEventInput = z.input<typeof calendarEventInputSchema>;
export type CalendarEventFields = z.output<typeof calendarEventInputSchema>;
export type CalendarEvent = z.output<typeof calendarEventSchema>;
export type RunFigures = z.infer<typeof runFiguresSchema>;
export type Occurrence = z.infer<typeof occurrenceSchema>;
export type OccurrencesQuery = z.infer<typeof occurrencesQuerySchema>;
export type OccurrencesResponse = z.infer<typeof occurrencesResponseSchema>;
