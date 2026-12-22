import { toolsOf, type Noun } from "../../language-tools";
import type { LimitStanding } from "./studio-drinks";

const { count } = toolsOf("en");

const DRINK: Noun = { one: "drink", several: "drinks" };
const FREE_DAY: Noun = {
  one: "alcohol-free day",
  several: "alcohol-free days",
};
const DAY: Noun = { one: "day", several: "days" };
const WEEK: Noun = { one: "week", several: "weeks" };

export interface AlcoholDays {
  readonly drinks: number;
  readonly withDrinks: number;
  readonly free: number;
  readonly stretch: number;
  readonly notLogged: number;
}

const notLoggedDays = (days: number): string =>
  days === 0 ? "" : ` ${count(days, DAY)} not logged.`;

function standingText(standing: LimitStanding): string {
  switch (standing.kind) {
    case "none":
      return "";
    case "under":
      return ` · ${String(standing.left)} left`;
    case "at":
      return " · at limit";
    case "over":
      return ` · ${String(standing.over)} over`;
  }
}

export const studioDrinksTabs = {
  tabList: "Drinks sections",
  tabs: {
    alcohol: "Alcohol",
    water: "Water",
    coffee: "Coffee",
    energy: "Energy",
    weight: "Weight",
  },
  tabUnits: {
    without: "without",
    noDrink: "no drink yet",
    today: "today",
    kilocalories: "kcal this month",
    fromAlcohol: "from alcohol",
  },
  noDrinkToEdit: "No alcoholic drink is logged yet, so there is none to edit.",
  counter: {
    title: "Alcohol-free for",
    toMatch: (days: number, longestDays: number) =>
      `${String(days)} of ${count(longestDays, DAY)}`,
    longest: (duration: string) => `Longest ${duration}`,
    longestDates: (duration: string, dates: string) =>
      `Longest ${duration} · ${dates}`,
    longestYet: "Longest yet",
    freshStart: "Fresh start",
    match: (day: string, time: string) => `You match it on ${day} at ${time}`,
    noDrink: "No drink logged yet",
    squareOfDays: (days: number) => `1 square = ${count(days, DAY)}`,
  },
  chips: {
    limit: (limit: number, standing: LimitStanding) =>
      `Limit ${String(limit)}${standingText(standing)}`,
    noLimit: "No limit",
    target: (target: number, met: number, weeks: number) =>
      `Target ${String(target)} · met ${String(met)} of ${String(weeks)}`,
    noTarget: "No target",
    average: (value: string, weeks: number) =>
      `Avg ${value} · ${String(weeks)} wk`,
    lastDays: (days: number) => `Last ${String(days)} days`,
    square: (amount: string) => `1 square = ${amount}`,
  },
  boxes: {
    overLimit: (over: number, weeks: number) =>
      `Over the limit · ${String(over)} of ${count(weeks, WEEK)}`,
    loggedDays: (days: number) => `${count(days, DAY)} logged`,
  },
  weekly: {
    water: "Water per week",
    coffee: "Coffee per week",
    weight: "Alcohol as body weight per week",
    summary: (period: string, inAll: string, thisWeek: string) =>
      `${period}: ${inAll} in all, ${thisWeek} this week.`,
  },
  month: {
    drinks: (month: string) => `Drinks in ${month}`,
    previous: (previous: string, day: string) => `from ${previous} by ${day}`,
    alcoholFree: "Alcohol-free days",
    ofLogged: (logged: string) => `of ${logged} logged`,
    freeThisWeek: (days: number) => `${String(days)} this week`,
    bestInWeeks: (weeks: number) => `best in ${String(weeks)} weeks`,
    energy: "Alcohol energy",
    energyIn: (month: string) => `Alcohol energy in ${month}`,
    bodyWeight: (weight: string) => `${weight} of body weight`,
    units: (units: string) => `${units} standard units`,
    sugary: "Sugary drinks this month",
  },
  period: {
    average: "Average a day",
    thisWeek: "This week",
    today: "Today",
    total: "In all",
    highest: "Highest",
    lastWeeks: (weeks: number) => `Last ${count(weeks, WEEK)}`,
  },
  impact: {
    title: "Weight this month",
    lost: "lost this month",
    gained: "gained this month",
    unchanged: "no change this month",
    without: "without alcohol",
    pace: "next month at this pace",
    month: "Alcohol this month",
    missing: "Change and pace need more weigh-ins",
    alcohol: "Alcohol as body weight",
    soda: "Soda as body weight",
  },
  matrix: {
    energySince: (day: string) => `Energy every day since ${day}`,
    weightSince: (day: string) => `Body weight every day since ${day}`,
    drinkLevels: "1, 2, 3+ drinks",
    volume: (energy: string, volume: string) => `${energy} (${volume})`,
    alcoholSummary: (
      period: string,
      { drinks, withDrinks, free, stretch, notLogged }: AlcoholDays,
    ) =>
      `${period}: ${count(drinks, DRINK)} on ${count(withDrinks, DAY)}, ${count(free, FREE_DAY)}, of which ${String(stretch)} in the current stretch.${notLoggedDays(notLogged)}`,
  },
};
