import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

export const DAY_MARKS_RANGE_MAX_DAYS = 400;
export const HOLIDAY_COUNTRIES = ["BE"] as const;
export const PUBLIC_DAY_KINDS = ["holiday", "eve"] as const;
export const PUBLIC_DAY_KEYS = [
  "new-years-day",
  "easter-monday",
  "labour-day",
  "ascension-day",
  "whit-monday",
  "national-day",
  "assumption",
  "all-saints-day",
  "armistice-day",
  "christmas-eve",
  "christmas-day",
  "new-years-eve",
] as const;

export const holidayCountrySchema = z.enum(HOLIDAY_COUNTRIES);
export const publicDayKeySchema = z.enum(PUBLIC_DAY_KEYS);

export const publicDaySchema = z.strictObject({
  key: publicDayKeySchema,
  kind: z.enum(PUBLIC_DAY_KINDS),
});

export const dayMarkSchema = z.strictObject({
  date: calendarDateSchema,
  publicDays: z.array(publicDaySchema),
  dayOff: z.boolean(),
  outings: z.int().min(0),
  alcoholicDrinks: z.int().min(0),
});

export const dayMarksQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const dayMarksResponseSchema = z.strictObject({
  country: holidayCountrySchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  days: z.array(dayMarkSchema),
});

export type HolidayCountry = z.infer<typeof holidayCountrySchema>;
export type PublicDayKey = z.infer<typeof publicDayKeySchema>;
export type PublicDayKind = (typeof PUBLIC_DAY_KINDS)[number];
export type PublicDay = z.infer<typeof publicDaySchema>;
export type DayMark = z.infer<typeof dayMarkSchema>;
export type DayMarksQuery = z.infer<typeof dayMarksQuerySchema>;
export type DayMarksResponse = z.infer<typeof dayMarksResponseSchema>;
