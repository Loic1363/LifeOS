export const DRINK_TYPES = [
  "water",
  "coffee",
  "soda",
  "beer",
  "wine",
  "spirits",
] as const;

export type DrinkType = (typeof DRINK_TYPES)[number];

export type DrinkMeasure = "volume" | "cups";

export type VolumeDrinkType = Exclude<DrinkType, "coffee">;

export type AlcoholicDrinkType = Exclude<VolumeDrinkType, "water" | "soda">;

export interface DrinkDefinition {
  readonly measure: DrinkMeasure;
  readonly sizesMl: readonly number[];
  readonly defaultSizeMl: number | null;
  readonly alcoholic: boolean;
  readonly defaultAbvPercent: number | null;
  readonly kcalPer100Ml: number | null;
  readonly kcalPerCup: number | null;
}

export const DRINK_CATALOG: Readonly<Record<DrinkType, DrinkDefinition>> = {
  water: {
    measure: "volume",
    sizesMl: [250],
    defaultSizeMl: 250,
    alcoholic: false,
    defaultAbvPercent: null,
    kcalPer100Ml: 0,
    kcalPerCup: null,
  },
  coffee: {
    measure: "cups",
    sizesMl: [],
    defaultSizeMl: null,
    alcoholic: false,
    defaultAbvPercent: null,
    kcalPer100Ml: null,
    kcalPerCup: 0,
  },
  soda: {
    measure: "volume",
    sizesMl: [330, 250],
    defaultSizeMl: 330,
    alcoholic: false,
    defaultAbvPercent: null,
    kcalPer100Ml: 42.4,
    kcalPerCup: null,
  },
  beer: {
    measure: "volume",
    sizesMl: [500, 330, 250],
    defaultSizeMl: 500,
    alcoholic: true,
    defaultAbvPercent: 5,
    kcalPer100Ml: 43,
    kcalPerCup: null,
  },
  wine: {
    measure: "volume",
    sizesMl: [125],
    defaultSizeMl: 125,
    alcoholic: true,
    defaultAbvPercent: 12,
    kcalPer100Ml: 68,
    kcalPerCup: null,
  },
  spirits: {
    measure: "volume",
    sizesMl: [40],
    defaultSizeMl: 40,
    alcoholic: true,
    defaultAbvPercent: 40,
    kcalPer100Ml: 237.5,
    kcalPerCup: null,
  },
};

export const VOLUME_DRINK_TYPES: readonly VolumeDrinkType[] =
  DRINK_TYPES.filter(
    (type): type is VolumeDrinkType => DRINK_CATALOG[type].measure === "volume",
  );

export const ALCOHOLIC_DRINK_TYPES: readonly AlcoholicDrinkType[] =
  DRINK_TYPES.filter(
    (type): type is AlcoholicDrinkType => DRINK_CATALOG[type].alcoholic,
  );

export function isDrinkType(value: string): value is DrinkType {
  return (DRINK_TYPES as readonly string[]).includes(value);
}

export function drinkDefinition(type: DrinkType): DrinkDefinition {
  return DRINK_CATALOG[type];
}
