import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

const spanFields = {
  from: calendarDateSchema,
  to: calendarDateSchema,
};

export const lastAlcoholicDrinkSchema = z.strictObject({
  date: calendarDateSchema,
  daysSince: z.int().min(0),
});

export const monthAlcoholSchema = z.strictObject({
  ...spanFields,
  loggedDays: z.int().min(0),
  alcoholFreeDays: z.int().min(0),
  alcoholicDrinks: z.int().min(0),
  alcoholUnits: z.number(),
  alcoholicKcal: z.number(),
  alcoholicBodyWeightKg: z.number(),
  sugaryKcal: z.number(),
  sugaryBodyWeightKg: z.number(),
});

export const previousMonthAlcoholSchema = z.strictObject({
  ...spanFields,
  alcoholicDrinks: z.int().min(0),
  alcoholUnits: z.number(),
});

export const alcoholChangeSchema = z.strictObject({
  alcoholicDrinks: z.int(),
  alcoholicDrinksFraction: z.number().nullable(),
  alcoholUnits: z.number(),
  alcoholUnitsFraction: z.number().nullable(),
});

export const beerEnergySchema = z.strictObject({
  ...spanFields,
  kcal: z.number(),
  bodyWeightKg: z.number(),
});

export const weightChangeWithoutAlcoholSchema = z.strictObject({
  actualChangeKg: z.number(),
  withoutAlcoholChangeKg: z.number(),
});

export const nextMonthAlcoholSchema = z.strictObject({
  kg: z.number().min(0),
  days: z.int().min(28).max(31),
});

export const alcoholWeightImpactSchema = z.strictObject({
  monthKg: z.number().min(0),
  withoutAlcohol: weightChangeWithoutAlcoholSchema.nullable(),
  nextMonth: nextMonthAlcoholSchema.nullable(),
});

export const drinkStatisticsResponseSchema = z.strictObject({
  date: calendarDateSchema,
  lastAlcoholicDrink: lastAlcoholicDrinkSchema.nullable(),
  month: monthAlcoholSchema,
  previousMonth: previousMonthAlcoholSchema,
  changes: alcoholChangeSchema,
  beerSinceNewYear: beerEnergySchema,
  weightImpact: alcoholWeightImpactSchema,
});

export type LastAlcoholicDrink = z.infer<typeof lastAlcoholicDrinkSchema>;
export type MonthAlcohol = z.infer<typeof monthAlcoholSchema>;
export type PreviousMonthAlcohol = z.infer<typeof previousMonthAlcoholSchema>;
export type AlcoholChange = z.infer<typeof alcoholChangeSchema>;
export type BeerEnergy = z.infer<typeof beerEnergySchema>;
export type WeightChangeWithoutAlcohol = z.infer<
  typeof weightChangeWithoutAlcoholSchema
>;
export type NextMonthAlcohol = z.infer<typeof nextMonthAlcoholSchema>;
export type AlcoholWeightImpact = z.infer<typeof alcoholWeightImpactSchema>;
export type DrinkStatisticsResponse = z.infer<
  typeof drinkStatisticsResponseSchema
>;
