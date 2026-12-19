import { toolsOf, type Noun } from "../../language-tools";
import type { Sentence, SentencePart } from "../../sentence";

const { count } = toolsOf("en");

const DRINK: Noun = { one: "drink", several: "drinks" };
const COFFEE: Noun = { one: "coffee", several: "coffees" };
const FREE_DAY: Noun = {
  one: "alcohol-free day",
  several: "alcohol-free days",
};
const WEEK: Noun = { one: "week", several: "weeks" };

export interface DayAmounts {
  readonly water: string | null;
  readonly coffees: number;
}

export type LimitStanding =
  | { readonly kind: "none" }
  | { readonly kind: "under"; readonly left: number }
  | { readonly kind: "at" }
  | { readonly kind: "over"; readonly over: number };

function amountsOf({ water, coffees }: DayAmounts): readonly SentencePart[] {
  const amounts: SentencePart[] = [
    ...(water === null
      ? []
      : [{ pill: `${water} of water`, tone: "neutral" } as const]),
    ...(coffees === 0
      ? []
      : [{ pill: count(coffees, COFFEE), tone: "neutral" } as const]),
  ];
  return amounts.flatMap((amount, index) =>
    index === 0 ? [amount] : [" and ", amount],
  );
}

function withAmounts(amounts: DayAmounts): readonly SentencePart[] {
  const parts = amountsOf(amounts);
  return parts.length === 0 ? [] : [" with ", ...parts];
}

function freeDays(days: number): SentencePart {
  return { pill: count(days, FREE_DAY), tone: "green", sign: "done" };
}

function streak(duration: string): SentencePart {
  return {
    pill: `alcohol-free for ${duration}`,
    tone: "coral",
    sign: "streak",
  };
}

function standingText(standing: LimitStanding): string {
  switch (standing.kind) {
    case "none":
      return " this week.";
    case "under":
      return ` this week, ${String(standing.left)} under your limit.`;
    case "at":
      return " this week, exactly your limit.";
    case "over":
      return ` this week, ${String(standing.over)} over your limit.`;
  }
}

const sentences = {
  noDrinkYet: (days: number): Sentence => [
    "No alcoholic drink is logged yet. You counted ",
    freeDays(days),
    " this week.",
  ],
  streak: (duration: string, days: number): Sentence => [
    "You have been ",
    streak(duration),
    " and counted ",
    freeDays(days),
    " this week.",
  ],
  bestStreak: (duration: string, days: number, weeks: number): Sentence => [
    "You have been ",
    streak(duration),
    " and counted ",
    freeDays(days),
    ` this week, your best in ${String(weeks)} weeks.`,
  ],
  longestStreak: (duration: string, days: number): Sentence => [
    "You have been ",
    streak(duration),
    ", your longest stretch yet, and counted ",
    freeDays(days),
    " this week.",
  ],
  freshStart: (duration: string, days: number): Sentence => [
    "You have been ",
    streak(duration),
    ", since your fresh start, and counted ",
    freeDays(days),
    " this week.",
  ],
  shortStreak: (duration: string, amounts: DayAmounts): Sentence => [
    "You have been ",
    streak(duration),
    ...withAmounts(amounts),
    " today.",
  ],
  recentDrink: (time: string, days: number): Sentence => [
    "Your last drink was ",
    { pill: `${time} ago`, tone: "coral" },
    ". You counted ",
    freeDays(days),
    " this week.",
  ],
  drinksToday: (
    drinks: number,
    weekDrinks: number,
    standing: LimitStanding,
  ): Sentence => [
    "You had ",
    { pill: count(drinks, DRINK), tone: "coral" },
    " today and ",
    {
      pill: String(weekDrinks),
      tone: standing.kind === "over" ? "coral" : "neutral",
    },
    standingText(standing),
  ],
  pastDrinks: (day: string, drinks: number, amounts: DayAmounts): Sentence => [
    `On ${day}, you had `,
    { pill: count(drinks, DRINK), tone: "coral" },
    ...withAmounts(amounts),
    ".",
  ],
  pastFree: (day: string, amounts: DayAmounts): Sentence => [
    `${day} was `,
    { pill: "alcohol-free", tone: "green", sign: "done" },
    ...withAmounts(amounts),
    ".",
  ],
  pastNotLogged: (day: string): Sentence => [`Nothing is logged for ${day}.`],
  todayNotLogged: "Nothing is logged today yet.",
};

export const studioDrinks = {
  title: "Drinks",
  loadFailed: "Couldn't load the drinks",
  views: {
    overview: "Overview",
    drinks: "Drinks",
    alcoholFree: "Alcohol-free days",
    energy: "Energy",
    water: "Water",
    coffee: "Coffee",
    soda: "Soda",
    weight: "Weight",
  },
  sections: {
    alcohol: "Alcohol",
    otherDrinks: "Other drinks",
    body: "Body",
    alcoholThisMonth: "Alcohol, this month",
    otherDrinksToday: "Other drinks, today",
    bodyThisMonth: "Body, this month",
  },
  editLastDrink: "Edit last drink",
  editGoals: "Edit goals",
  goals: {
    title: "Goals",
    drinks: (drinks: number) => `${count(drinks, DRINK)} a week at most`,
    alcoholFree: (days: number) => `${count(days, FREE_DAY)} a week`,
    none: "No weekly goal is set.",
  },
  strip: {
    label: "Choose a day",
    drinks: (day: string, drinks: number) => `${day}: ${count(drinks, DRINK)}`,
    free: (day: string) => `${day}: alcohol-free`,
    notLogged: (day: string) => `${day}: not logged`,
  },
  sentences,
  charts: {
    drinks: "Drinks per week",
    alcoholFree: "Alcohol-free days per week",
    energy: "Alcohol energy per week",
    water: "Water per day",
    coffee: "Coffee per day",
    soda: "Soda per day",
    limit: (limit: number) => `Limit ${String(limit)}`,
    target: (target: number) => `Target ${String(target)}`,
    averageOver: (average: string, over: string) =>
      `${average} on average ${over}`,
    totalOver: (total: string, over: string) => `${total} ${over}`,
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
    title: "This week, day by day",
    titleOfPast: "That week, day by day",
    range: (from: string, to: string) => `${from} to ${to}`,
    free: "Alcohol-free",
    drinks: (drinks: number) => count(drinks, DRINK),
    notLogged: "Not logged",
    water: (volume: string) => `${volume} of water`,
    coffees: (coffees: number) => count(coffees, COFFEE),
  },
  ring: {
    title: "Alcohol-free",
    toMatch: (rest: string, longest: string, dates: string) =>
      `${rest} to go to match your longest stretch, ${longest}, ${dates}.`,
    longestYet: (dates: string) => `Your longest stretch yet, ${dates}.`,
    noDrink: "No drink logged yet",
  },
  month: {
    soFar: (month: string) => `${month} so far`,
    drinks: "Drinks",
    change: (change: string, previous: string, day: string) =>
      `${change}, from ${previous} by ${day}`,
    alcoholFree: "Alcohol-free days",
    ofLogged: (logged: string) => `of ${logged} logged`,
    energy: "Alcohol energy",
    bodyWeight: (weight: string) => `${weight} of body weight`,
    units: "Standard units",
    sugary: "Sugary drinks",
  },
  period: {
    weekly: "Weekly figures",
    days: (days: number) => `Last ${String(days)} days`,
    average: "Average",
    perWeek: (amount: string) => `${amount} a week`,
    perDay: (amount: string) => `${amount} a day`,
    thisWeek: "This week",
    thisMonth: "This month",
    today: "Today",
    total: "In all",
    highest: "Highest",
    overLimit: "Weeks over the limit",
    atTarget: "Weeks at the target",
    limit: "Weekly limit",
    target: "Weekly target",
    ofWeeks: (some: number, weeks: number) =>
      `${String(some)} of ${count(weeks, WEEK)}`,
    todayOnly: (today: string) => `${today} today`,
    todayAndAverage: (today: string, average: string, over: string) =>
      `${today} today, ${average} on average ${over}`,
    todayAndHighest: (today: string, highest: string) =>
      `${today} today, ${highest} at most`,
  },
  impact: {
    title: "Impact on weight",
    month: "Alcohol this month",
    without: "Without it",
    insteadOf: (weight: string) => `instead of ${weight}`,
    pace: "At this pace",
    nextMonth: "next month",
    equivalents: "Energy as body weight",
    alcohol: "Alcohol",
    soda: "Soda",
    missing:
      "The change without alcohol and the pace need more weights and more days.",
  },
  timerTitle: "Current stretch",
};
