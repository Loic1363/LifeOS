import { z } from "zod";

export const DRINK_TYPES = [
  "water",
  "coffee",
  "soda",
  "beer",
  "wine",
  "spirits",
] as const;

export const SERVING_QUANTITY_MIN = 1;
export const SERVING_QUANTITY_MAX = 50;
export const SERVINGS_PER_DAY_MAX = 100;

export const ABV_PERCENT_MIN = 0.5;
export const ABV_PERCENT_MAX = 70;
export const ABV_PERCENT_STEP = 0.1;

export const WATER_SIZES_ML = [250] as const;
export const SODA_SIZES_ML = [330, 250] as const;
export const BEER_SIZES_ML = [500, 330, 250] as const;
export const WINE_SIZES_ML = [125] as const;
export const SPIRITS_SIZES_ML = [40] as const;

export const DEFAULT_SIZE_ML = {
  water: 250,
  soda: 330,
  beer: 500,
  wine: 125,
  spirits: 40,
} as const;

export const DEFAULT_ABV_PERCENT = {
  beer: 5,
  wine: 12,
  spirits: 40,
} as const;

export const DEFAULT_KCAL_PER_100_ML = {
  water: 0,
  soda: 42.4,
  beer: 43,
  wine: 68,
  spirits: 237.5,
} as const;

export const COFFEE_KCAL_PER_CUP = 0;

export const KCAL_PER_KG_BODY_WEIGHT = 7700;

export const servingQuantitySchema = z
  .int()
  .min(SERVING_QUANTITY_MIN)
  .max(SERVING_QUANTITY_MAX);

export const abvPercentSchema = z
  .number()
  .min(ABV_PERCENT_MIN)
  .max(ABV_PERCENT_MAX)
  .multipleOf(ABV_PERCENT_STEP);

const noSize = z.null().default(null);
const noAbv = z.null().default(null);

export const waterServingSchema = z.strictObject({
  type: z.literal("water"),
  sizeMl: z.literal(WATER_SIZES_ML).default(DEFAULT_SIZE_ML.water),
  quantity: servingQuantitySchema,
  abvPercent: noAbv,
});

export const coffeeServingSchema = z.strictObject({
  type: z.literal("coffee"),
  sizeMl: noSize,
  quantity: servingQuantitySchema,
  abvPercent: noAbv,
});

export const sodaServingSchema = z.strictObject({
  type: z.literal("soda"),
  sizeMl: z.literal(SODA_SIZES_ML).default(DEFAULT_SIZE_ML.soda),
  quantity: servingQuantitySchema,
  abvPercent: noAbv,
});

export const beerServingSchema = z.strictObject({
  type: z.literal("beer"),
  sizeMl: z.literal(BEER_SIZES_ML).default(DEFAULT_SIZE_ML.beer),
  quantity: servingQuantitySchema,
  abvPercent: abvPercentSchema.default(DEFAULT_ABV_PERCENT.beer),
});

export const wineServingSchema = z.strictObject({
  type: z.literal("wine"),
  sizeMl: z.literal(WINE_SIZES_ML).default(DEFAULT_SIZE_ML.wine),
  quantity: servingQuantitySchema,
  abvPercent: abvPercentSchema.default(DEFAULT_ABV_PERCENT.wine),
});

export const spiritsServingSchema = z.strictObject({
  type: z.literal("spirits"),
  sizeMl: z.literal(SPIRITS_SIZES_ML).default(DEFAULT_SIZE_ML.spirits),
  quantity: servingQuantitySchema,
  abvPercent: abvPercentSchema.default(DEFAULT_ABV_PERCENT.spirits),
});

export const drinkServingSchema = z.discriminatedUnion("type", [
  waterServingSchema,
  coffeeServingSchema,
  sodaServingSchema,
  beerServingSchema,
  wineServingSchema,
  spiritsServingSchema,
]);

export const drinkServingsSchema = z
  .array(drinkServingSchema)
  .max(SERVINGS_PER_DAY_MAX);

export type DrinkType = (typeof DRINK_TYPES)[number];
export type DrinkServingInput = z.input<typeof drinkServingSchema>;
export type DrinkServing = z.output<typeof drinkServingSchema>;
