import { z } from "zod";
import { timeOfDaySchema } from "../common/calendar.js";
import { personNameSchema } from "../people/people.js";

export const OUTING_DESCRIPTION_MIN_LENGTH = 1;
export const OUTING_DESCRIPTION_MAX_LENGTH = 120;
export const OUTING_PEOPLE_MAX = 12;
export const OUTINGS_PER_DAY_MAX = 20;

export const outingInputSchema = z.strictObject({
  description: z
    .string()
    .min(OUTING_DESCRIPTION_MIN_LENGTH)
    .max(OUTING_DESCRIPTION_MAX_LENGTH),
  start: timeOfDaySchema.nullable().default(null),
  end: timeOfDaySchema.nullable().default(null),
  people: z.array(personNameSchema).max(OUTING_PEOPLE_MAX).default([]),
});

export const outingsInputSchema = z
  .array(outingInputSchema)
  .max(OUTINGS_PER_DAY_MAX);

export const outingSchema = z.strictObject({
  description: z.string().min(OUTING_DESCRIPTION_MIN_LENGTH),
  start: timeOfDaySchema.nullable(),
  end: timeOfDaySchema.nullable(),
  endsNextDay: z.boolean(),
  people: z.array(personNameSchema),
});

export type OutingInput = z.input<typeof outingInputSchema>;
export type OutingFields = z.output<typeof outingInputSchema>;
export type Outing = z.infer<typeof outingSchema>;
