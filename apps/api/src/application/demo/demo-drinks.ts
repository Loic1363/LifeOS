import type { DrinkServingDraft } from "../../domain/day/drink-serving.js";
import type { DemoDay } from "./demo-timeline.js";
import type { SeededRandom } from "../../domain/numbers/seeded-random.js";

const WATER_GLASS_ML = 250;
const SODA_SIZES_ML = [330, 250] as const;
const BEER_LARGE_ML = 500;
const BEER_SMALL_ML = 330;
const WINE_GLASS_ML = 125;
const SPIRITS_SHOT_ML = 40;

const COFFEE_DAY_CHANCE = 0.88;
const SODA_DAY_CHANCE = 0.15;
const WEEKEND_BEER_CHANCE = 0.85;
const WEEKDAY_BEER_CHANCE = 0.12;
const SMALL_BEER_CHANCE = 0.25;
const WINE_CHANCE = 0.07;
const WEEKEND_SPIRITS_CHANCE = 0.08;
const WEEKDAY_SPIRITS_CHANCE = 0.02;

const WEEKEND_BEER_MIN = 2;
const WEEKEND_BEER_EXTRA_MAX = 3;

function serving(
  type: DrinkServingDraft["type"],
  quantity: number,
  sizeMl: number | null,
): DrinkServingDraft {
  return { type, sizeMl, quantity, abvPercent: null };
}

function beerSizeMl(random: SeededRandom): number {
  return random.chance(SMALL_BEER_CHANCE) ? BEER_SMALL_ML : BEER_LARGE_ML;
}

function beer(
  day: DemoDay,
  wentOut: boolean,
  random: SeededRandom,
): DrinkServingDraft[] {
  if (day.isWeekendNight) {
    if (!wentOut && !random.chance(WEEKEND_BEER_CHANCE * day.alcoholLevel)) {
      return [];
    }
    const maximum =
      WEEKEND_BEER_MIN + Math.round(WEEKEND_BEER_EXTRA_MAX * day.alcoholLevel);
    return [
      serving(
        "beer",
        random.integer(WEEKEND_BEER_MIN, maximum),
        beerSizeMl(random),
      ),
    ];
  }
  if (!wentOut && !random.chance(WEEKDAY_BEER_CHANCE * day.alcoholLevel)) {
    return [];
  }
  return [serving("beer", random.integer(1, 2), beerSizeMl(random))];
}

function occasionalAlcohol(
  day: DemoDay,
  random: SeededRandom,
): DrinkServingDraft[] {
  const servings: DrinkServingDraft[] = [];
  if (random.chance(WINE_CHANCE * day.alcoholLevel)) {
    servings.push(serving("wine", random.integer(1, 3), WINE_GLASS_ML));
  }
  const spiritsChance = day.isWeekendNight
    ? WEEKEND_SPIRITS_CHANCE
    : WEEKDAY_SPIRITS_CHANCE;
  if (random.chance(spiritsChance * day.alcoholLevel)) {
    servings.push(serving("spirits", random.integer(1, 2), SPIRITS_SHOT_ML));
  }
  return servings;
}

export function demoDrinks(
  day: DemoDay,
  wentOut: boolean,
  random: SeededRandom,
): DrinkServingDraft[] {
  const servings = [serving("water", random.integer(4, 10), WATER_GLASS_ML)];
  if (random.chance(COFFEE_DAY_CHANCE)) {
    servings.push(serving("coffee", random.integer(1, 4), null));
  }
  if (random.chance(SODA_DAY_CHANCE)) {
    servings.push(serving("soda", 1, random.pick(SODA_SIZES_ML)));
  }
  return [
    ...servings,
    ...beer(day, wentOut, random),
    ...occasionalAlcohol(day, random),
  ];
}
