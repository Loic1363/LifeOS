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
      return `, ${String(standing.left)} under your limit`;
    case "at":
      return ", exactly your limit";
    case "over":
      return `, ${String(standing.over)} over your limit`;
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
      `${String(days)} of ${count(longestDays, DAY)}.`,
    longest: (duration: string, dates: string) =>
      `Your longest stretch, ${duration}, ran from ${dates}`,
    match: (day: string, time: string) =>
      `; you match it on ${day} at ${time}.`,
    longestYet: (since: string) => `Your longest stretch yet, ${since}.`,
    noDrink: "No drink logged yet",
    squareOfDays: (days: number) => `One square is ${count(days, DAY)}.`,
  },
  lines: {
    dot: "One dot is one drink.",
    fullColumnIsLimit: (limit: number) =>
      `A full column is your limit of ${String(limit)}`,
    limit: (limit: number) => `Your limit is ${String(limit)}`,
    overLimit: (over: number, weeks: number) =>
      over === 0
        ? `, kept in all ${String(weeks)} weeks.`
        : `; ${String(over)} of ${count(weeks, WEEK)} went over it, in a stronger color.`,
    noLimit: "Weekly limit: not set.",
    squareIsDay: "One square is one day.",
    target: (target: number, reached: number, weeks: number) =>
      `Your target of ${String(target)}, the line, is met in ${String(reached)} of ${count(weeks, WEEK)}.`,
    noTarget: "Weekly target: not set.",
    thisWeek: (figure: string, standing: LimitStanding) =>
      `This week ${figure}${standingText(standing)}.`,
    average: (average: string, over: string) =>
      `${average} a week on average ${over}.`,
    square: (amount: string) => `One square is ${amount}.`,
    lastDays: (days: number) => `Last ${String(days)} days.`,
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
  },
  impact: {
    title: "Weight this month",
    lost: "lost this month",
    gained: "gained this month",
    unchanged: "no change this month",
    without: "without alcohol",
    pace: "next month at this pace",
    month: "Alcohol this month",
    ofBodyWeight:
      "This is the body weight that the energy of alcohol stands for.",
    alcohol: "Alcohol as body weight",
    soda: "Soda as body weight",
  },
  matrix: {
    weightSince: (day: string) =>
      `Body weight from alcohol and soda, every day since ${day}`,
    volume: (energy: string, volume: string) => `${energy} (${volume})`,
    alcoholSummary: (
      period: string,
      { drinks, withDrinks, free, stretch, notLogged }: AlcoholDays,
    ) =>
      `${period}: ${count(drinks, DRINK)} on ${count(withDrinks, DAY)}, ${count(free, FREE_DAY)}, of which ${String(stretch)} in the current stretch.${notLoggedDays(notLogged)}`,
  },
};
