import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

export const PERSON_NAME_MIN_LENGTH = 1;
export const PERSON_NAME_MAX_LENGTH = 40;
export const PEOPLE_SEEN_WINDOW_DAYS = 30;

const recordIdSchema = z.int().min(1);

export const personNameSchema = z
  .string()
  .min(PERSON_NAME_MIN_LENGTH)
  .max(PERSON_NAME_MAX_LENGTH);

export const personSchema = z.strictObject({
  id: recordIdSchema,
  name: personNameSchema,
});

export const peopleResponseSchema = z.strictObject({
  people: z.array(personSchema),
});

export const peopleSeenQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
});

export const personSeenSchema = z.strictObject({
  name: personNameSchema,
  outings: z.int().min(1),
});

export const peopleSeenResponseSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  people: z.array(personSeenSchema),
});

export type Person = z.infer<typeof personSchema>;
export type PeopleResponse = z.infer<typeof peopleResponseSchema>;
export type PeopleSeenQuery = z.infer<typeof peopleSeenQuerySchema>;
export type PersonSeen = z.infer<typeof personSeenSchema>;
export type PeopleSeenResponse = z.infer<typeof peopleSeenResponseSchema>;
