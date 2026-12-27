import { toolsOf, type Noun } from "../../language-tools";

const { count } = toolsOf("en");

const DRINK: Noun = { one: "drink", several: "drinks" };
const COFFEE: Noun = { one: "coffee", several: "coffees" };
const FREE_DAY: Noun = {
  one: "alcohol-free day",
  several: "alcohol-free days",
};
const DAY: Noun = { one: "day", several: "days" };
const WEEK: Noun = { one: "week", several: "weeks" };

export interface MatrixAmounts {
  readonly total: string;
  readonly highest: string;
  readonly withAmount: number;
  readonly logged: number;
  readonly notLogged: number;
}

const notLoggedDays = (days: number): string =>
  days === 0 ? "" : ` ${count(days, DAY)} not logged.`;

export type LimitStanding =
  | { readonly kind: "none" }
  | { readonly kind: "under"; readonly left: number }
  | { readonly kind: "at" }
  | { readonly kind: "over"; readonly over: number };

export const studioDrinks = {
  title: "Drinks",
  loadFailed: "Couldn't load the drinks",
  editLastDrink: "Edit last drink",
  editGoals: "Edit goals",
  charts: {
    drinks: "Drinks per week",
    alcoholFree: "Alcohol-free days per week",
    energy: "Alcohol energy per week",
    water: "Water per day",
    coffee: "Coffee per day",
    soda: "Soda per day",
    beer: (drinks: string, volume: string) => `${drinks} · ${volume} of beer`,
    freeDays: (days: number, logged: string) =>
      `${count(days, FREE_DAY)} · ${logged} logged`,
    equivalent: (energy: string, weight: string) => `${energy} · ${weight}`,
  },
  summaries: {
    weeks: (weeks: number, from: string, to: string) =>
      `${count(weeks, WEEK)} from ${from} to ${to}`,
    days: (days: number, from: string, to: string) =>
      `${String(days)} days from ${from} to ${to}`,
    drinks: (period: string, latest: string) =>
      `${period}: this week ${latest}.`,
    averageDrinks: (average: string, over: string) =>
      `On average ${average} alcoholic drinks a week ${over}.`,
    limit: (limit: string, over: number, weeks: number) =>
      `The weekly max is ${limit}; ${String(over)} of the ${count(weeks, WEEK)} shown went over it.`,
    noLimit: "No weekly max is set.",
    alcoholFree: (period: string, latest: number) =>
      `${period}: this week ${count(latest, FREE_DAY)}.`,
    averageAlcoholFree: (average: string, over: string) =>
      `On average ${average} alcohol-free days a week ${over}.`,
    target: (target: string, reached: number, weeks: number) =>
      `The weekly target is ${target}; ${String(reached)} of the ${count(weeks, WEEK)} shown reached it.`,
    noTarget: "No weekly target is set.",
    energy: (period: string, total: string, latest: string) =>
      `${period}: ${total} from alcohol in all. This week ${latest}.`,
    water: (period: string, average: string, over: string) =>
      `${period}: on average ${average} of water a day ${over}.`,
    coffee: (period: string, total: string) =>
      `${period}: ${total} of coffee in all.`,
    soda: (period: string, total: string) =>
      `${period}: ${total} of soda in all.`,
    none: "No data in this period.",
  },
  week: {
    free: "Alcohol-free",
    drinks: (drinks: number) => count(drinks, DRINK),
    notLogged: "Not logged",
    water: (volume: string) => `${volume} of water`,
    coffees: (coffees: number) => count(coffees, COFFEE),
  },
  matrix: {
    everyDay: "Every day",
    since: (day: string) => `Every day since ${day}`,
    legend: "Meaning of the squares",
    currentStretch: "Current stretch",
    less: "Less",
    more: "More",
    energyParts: (alcohol: string, soda: string) =>
      `alcohol ${alcohol}, soda ${soda}`,
    amountSummary: (
      period: string,
      { total, highest, withAmount, logged, notLogged }: MatrixAmounts,
    ) =>
      `${period}: ${total} in all, on ${String(withAmount)} of the ${count(logged, DAY)} logged, ${highest} at most in a day.${notLoggedDays(notLogged)}`,
  },
};
