import { z } from "zod";

export const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ISO_WEEK_PATTERN = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;

export const calendarDateSchema = z
  .string()
  .regex(CALENDAR_DATE_PATTERN, "must be a calendar date in YYYY-MM-DD format");

export const timeOfDaySchema = z
  .string()
  .regex(TIME_OF_DAY_PATTERN, "must be a time of day in HH:MM format");

export const isoWeekSchema = z
  .string()
  .regex(ISO_WEEK_PATTERN, "must be an ISO week in YYYY-Www format");

export const instantSchema = z.iso.datetime();

export type CalendarDateText = z.infer<typeof calendarDateSchema>;
export type TimeOfDayText = z.infer<typeof timeOfDaySchema>;
export type IsoWeekText = z.infer<typeof isoWeekSchema>;
export type InstantText = z.infer<typeof instantSchema>;
