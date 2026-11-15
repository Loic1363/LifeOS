import { z } from "zod";
import { instantSchema } from "../common/calendar.js";

export const ALCOHOLIC_DRINK_TYPES = ["beer", "wine", "spirits"] as const;

export const LOG_DAY_START_HOUR = 5;

const recordedInstantsSchema = z.array(instantSchema).default([]);

export const drinkTimesSchema = z.strictObject({
  beer: recordedInstantsSchema,
  wine: recordedInstantsSchema,
  spirits: recordedInstantsSchema,
});

export type AlcoholicDrinkType = (typeof ALCOHOLIC_DRINK_TYPES)[number];
export type DrinkTimesInput = z.input<typeof drinkTimesSchema>;
export type DrinkTimes = z.output<typeof drinkTimesSchema>;

export const NO_DRINK_TIMES: DrinkTimes = { beer: [], wine: [], spirits: [] };
