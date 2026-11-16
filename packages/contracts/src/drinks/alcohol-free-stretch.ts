import { z } from "zod";
import { calendarDateSchema, instantSchema } from "../common/calendar.js";

export const ALCOHOL_FREE_STRETCH_STATES = ["no_data", "counting"] as const;

export const longestStretchSchema = z.strictObject({
  start: instantSchema,
  end: instantSchema.nullable(),
});

export const alcoholFreeStretchResponseSchema = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("no_data") }),
  z.strictObject({
    state: z.literal("counting"),
    currentStretchStart: instantSchema,
    lastDrinkDay: calendarDateSchema,
    longestStretch: longestStretchSchema,
  }),
]);

export type AlcoholFreeStretchState =
  (typeof ALCOHOL_FREE_STRETCH_STATES)[number];
export type LongestStretch = z.infer<typeof longestStretchSchema>;
export type AlcoholFreeStretchResponse = z.infer<
  typeof alcoholFreeStretchResponseSchema
>;
