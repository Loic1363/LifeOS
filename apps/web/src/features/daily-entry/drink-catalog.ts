import {
  BEER_SIZES_ML,
  DEFAULT_ABV_PERCENT,
  DEFAULT_SIZE_ML,
  DRINK_TYPES,
  SODA_SIZES_ML,
  SPIRITS_SIZES_ML,
  WATER_SIZES_ML,
  WINE_SIZES_ML,
  type DrinkType,
} from "@lifeos/contracts";

export type DrinkGroupName = "everyDay" | "alcohol";

export interface DrinkGroup {
  readonly name: DrinkGroupName;
  readonly kinds: readonly DrinkKind[];
}

export interface DrinkKind {
  readonly type: DrinkType;
  readonly group: DrinkGroupName;
  readonly sizesMl: readonly number[];
  readonly defaultSizeMl: number | null;
  readonly defaultAbvPercent: number | null;
}

const KINDS: Readonly<Record<DrinkType, DrinkKind>> = {
  water: {
    type: "water",
    group: "everyDay",
    sizesMl: WATER_SIZES_ML,
    defaultSizeMl: DEFAULT_SIZE_ML.water,
    defaultAbvPercent: null,
  },
  coffee: {
    type: "coffee",
    group: "everyDay",
    sizesMl: [],
    defaultSizeMl: null,
    defaultAbvPercent: null,
  },
  soda: {
    type: "soda",
    group: "everyDay",
    sizesMl: SODA_SIZES_ML,
    defaultSizeMl: DEFAULT_SIZE_ML.soda,
    defaultAbvPercent: null,
  },
  beer: {
    type: "beer",
    group: "alcohol",
    sizesMl: BEER_SIZES_ML,
    defaultSizeMl: DEFAULT_SIZE_ML.beer,
    defaultAbvPercent: DEFAULT_ABV_PERCENT.beer,
  },
  wine: {
    type: "wine",
    group: "alcohol",
    sizesMl: WINE_SIZES_ML,
    defaultSizeMl: DEFAULT_SIZE_ML.wine,
    defaultAbvPercent: DEFAULT_ABV_PERCENT.wine,
  },
  spirits: {
    type: "spirits",
    group: "alcohol",
    sizesMl: SPIRITS_SIZES_ML,
    defaultSizeMl: DEFAULT_SIZE_ML.spirits,
    defaultAbvPercent: DEFAULT_ABV_PERCENT.spirits,
  },
};

export const drinkKinds: readonly DrinkKind[] = DRINK_TYPES.map(
  (type) => KINDS[type],
);

export const drinkGroups: readonly DrinkGroup[] = (
  ["everyDay", "alcohol"] as const
).map((name) => ({
  name,
  kinds: drinkKinds.filter((kind) => kind.group === name),
}));

export function drinkKind(type: DrinkType): DrinkKind {
  return KINDS[type];
}

export function isAlcoholic(kind: DrinkKind): boolean {
  return kind.defaultAbvPercent !== null;
}
