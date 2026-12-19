import type { Noun } from "../language/language-tools.js";
import { amountTextsIn } from "./series-wording-builders.js";
import type {
  MomentWording,
  SeriesWording,
  StatisticsWords,
  TargetNoun,
} from "./statistics-words.js";

const { counted, formatted, kilograms, shortNumber } = amountTextsIn("en");

type AmountText = (value: number) => string;

function named(
  name: string,
  high: string,
  low: string,
  amountOf: AmountText,
): SeriesWording {
  return {
    high,
    low,
    plural: false,
    amountOf,
    readingOf: (value) => `${name} ${amountOf(value)}`,
  };
}

function amountOfSomething(
  something: string,
  amountOf: AmountText,
): SeriesWording {
  return {
    high: `more ${something}`,
    low: `less ${something}`,
    plural: false,
    amountOf,
    readingOf: (value) =>
      value === 0 ? `no ${something}` : `${amountOf(value)} of ${something}`,
  };
}

function numberOf(one: string, several: string): SeriesWording {
  return {
    high: `more ${several}`,
    low: `fewer ${several}`,
    plural: true,
    amountOf: shortNumber,
    readingOf: (value) =>
      value === 0 ? `no ${several}` : counted(value, { one, several }),
  };
}

const outOfFive: AmountText = (value) => `${shortNumber(value)} of 5`;

function moment(text: string): MomentWording {
  return { text, alone: text, from: text, until: text };
}

const TARGET_NOUNS: Readonly<Record<TargetNoun, Noun>> = {
  gymSession: { one: "gym session", several: "gym sessions" },
  englishEpisode: { one: "English episode", several: "English episodes" },
  page: { one: "page", several: "pages" },
  drink: { one: "drink", several: "drinks" },
  kilometre: { one: "km", several: "km" },
  newWord: { one: "new word", several: "new words" },
  outing: { one: "outing", several: "outings" },
};

function listed(texts: readonly string[]): string {
  return texts.length < 2
    ? texts.join("")
    : `${texts.slice(0, -1).join(", ")} and ${texts.at(-1) ?? ""}`;
}

function daysText(days: number): string {
  return `${String(days)} more ${days === 1 ? "day" : "days"}`;
}

export const ENGLISH_STATISTICS_WORDS: StatisticsWords = {
  series: {
    weight: named("weight", "a higher weight", "a lower weight", kilograms),
    sleepScore: named(
      "sleep score",
      "a higher sleep score",
      "a lower sleep score",
      formatted("score"),
    ),
    sleepDuration: {
      ...amountOfSomething("sleep", formatted("duration")),
      high: "a longer night",
      low: "a shorter night",
    },
    deepSleep: amountOfSomething("deep sleep", formatted("duration")),
    lightSleep: amountOfSomething("light sleep", formatted("duration")),
    remSleep: amountOfSomething("REM sleep", formatted("duration")),
    awakeTime: {
      high: "more time awake in the night",
      low: "less time awake in the night",
      highAtMoment: "more time awake",
      lowAtMoment: "less time awake",
      plural: false,
      amountOf: formatted("duration"),
      readingOf: (value) =>
        value === 0 ? "no time awake" : `${formatted("duration")(value)} awake`,
    },
    steps: {
      ...numberOf("step", "steps"),
      amountOf: formatted("steps"),
      readingOf: formatted("steps"),
    },
    runningDistance: amountOfSomething("running", formatted("distance")),
    restingHeartRate: named(
      "resting heart rate",
      "a higher resting heart rate",
      "a lower resting heart rate",
      formatted("heartRate"),
    ),
    stress: named(
      "stress",
      "higher stress",
      "lower stress",
      formatted("score"),
    ),
    bodyBattery: named(
      "Body Battery",
      "a higher Body Battery",
      "a lower Body Battery",
      formatted("score"),
    ),
    alcoholicDrinks: numberOf("alcoholic drink", "alcoholic drinks"),
    coffee: numberOf("coffee", "coffees"),
    water: amountOfSomething("water", formatted("volume")),
    outings: numberOf("outing", "outings"),
    mood: named("mood", "a better mood", "a lower mood", outOfFive),
    energy: named("energy", "more energy", "less energy", outOfFive),
    gymSets: numberOf("gym set", "gym sets"),
    englishTime: amountOfSomething("English", formatted("duration")),
    pagesRead: numberOf("page read", "pages read"),
    newWords: numberOf("new word", "new words"),
  },
  habits: {
    anyAlcoholicDrink: { name: "any alcoholic drink", plural: false },
    severalAlcoholicDrinks: {
      name: "3 or more alcoholic drinks",
      plural: true,
    },
    severalCoffees: { name: "2 or more coffees", plural: true },
    manySteps: { name: "10,000 steps or more", plural: true },
    run: { name: "a run", plural: false },
    gymSession: { name: "a gym session", plural: false },
    outing: { name: "an outing", plural: false },
    englishTime: { name: "English time", plural: false },
    pagesRead: { name: "pages read", plural: true },
    shortNight: { name: "a night under 6 hours", plural: false },
  },
  differenceUnits: {
    kilograms: { one: "kg", several: "kg" },
    score: { one: "point", several: "points" },
    seconds: { one: "min", several: "min" },
    steps: { one: "step", several: "steps" },
    metres: { one: "km", several: "km" },
    beatsPerMinute: { one: "bpm", several: "bpm" },
    drinks: { one: "drink", several: "drinks" },
    cups: { one: "cup", several: "cups" },
    millilitres: { one: "L", several: "L" },
    outings: { one: "outing", several: "outings" },
    outOfFive: { one: "on 5", several: "on 5" },
    sets: { one: "set", several: "sets" },
    pages: { one: "page", several: "pages" },
    words: { one: "word", several: "words" },
  },
  delays: {
    sameDay: "the same day",
    followingDay: "the following day",
    nextDay: "the next day",
    nextNight: "the next night",
    oneDayLater: "one day later",
  },
  bestDayMoments: {
    dayBefore: "the day before",
    sameNight: "the same night",
    nightBefore: "the night before",
    followingDay: "the following day",
    sameDay: "the same day",
  },
  dayMoments: [
    { ...moment("the trigger day"), alone: "on the trigger day" },
    moment("the next day"),
    moment("the day after"),
    moment("the third day"),
  ],
  nightMoments: [
    moment("the night that follows"),
    moment("the second night"),
    moment("the third night"),
    moment("the fourth night"),
  ],
  listed,
  interval: (low, high, unit) =>
    `${low} to ${high}${unit === null ? "" : ` ${unit}`}`,
  goWith: (leading, plural, following) =>
    `${leading} ${plural ? "go" : "goes"} with ${following}`,
  since: (day) => `since ${day}`,
  overLastDays: (days) => `over the last ${String(days)} days`,
  overPeriod: (period, clause, delay) => `${period}, ${clause} ${delay}.`,
  lastNightReading: (reading) => `Last night: ${reading}.`,
  yesterdayReading: (reading) => `Yesterday: ${reading}.`,
  recentAverage: (days, recent, usual, period) =>
    `Last ${String(days)} days, average per day: ${recent}, against ${usual} ${period}.`,
  milestone: (thresholdKg, remainingKg, weeks) =>
    `Next weight milestone: ${String(thresholdKg)} kg, ${String(remainingKg)} kg to go, in about ${String(weeks)} ${weeks === 1 ? "week" : "weeks"} at your current pace.`,
  weeklyTarget: (target, noun) =>
    `Your weekly target: ${counted(target, TARGET_NOUNS[noun])}.`,
  weeklyMaximum: (drinks) =>
    `Your weekly maximum: ${counted(drinks, TARGET_NOUNS.drink)}.`,
  targetWeight: (target) => `Your target weight: ${String(target)} kg.`,
  weekSoFar: (amount, target, noun) =>
    `This week so far: ${shortNumber(amount)} of ${counted(target, TARGET_NOUNS[noun])}.`,
  weekSoFarAtMost: (drinks, limit) =>
    `This week so far: ${String(drinks)} of ${counted(limit, TARGET_NOUNS.drink)} at most.`,
  habitNotReady: (days, measureDays) =>
    `Nothing is clear yet. A habit is compared once it has ${String(days)} days with it and ${String(days)} days without it, and the measure ${String(measureDays)} days with a value.`,
  noHabitClear:
    "Nothing is clear yet: no habit goes with a reliable difference.",
  favorable: "Favorable",
  unfavorable: "Unfavorable",
  labelled: (label, text) => `${label}: ${text}.`,
  clearest: (texts) => `Clearest: ${listed(texts)}.`,
  withDifference: (text, difference) => `${text} (${difference})`,
  bestDayNames: { mood: "mood", energy: "energy", sleepScore: "sleep score" },
  bestAgainstWorst: (name, best, worst, differences) =>
    `On days when your ${name} is ${String(best)} or more, against ${String(worst)} or less: ${listed(differences)}.`,
  noSeriesClear:
    "Nothing is clear yet: no series differs reliably between your best and worst days.",
  daysTooAlike:
    "Nothing is clear yet: your days are too alike to tell the best from the worst.",
  tooFewBestDays: (minimumDays, daysNeeded) =>
    `Nothing is clear yet. Best and worst days need ${String(minimumDays)} days with a value: ${daysText(daysNeeded)}.`,
  aftermathNotReady: (days, measureDays) =>
    `Nothing is clear yet. A day after the trigger is compared once it has ${String(days)} days, against ${String(days)} baseline days, and its outcome ${String(measureDays)} days with a value.`,
  nothingClearAfter: (trigger) =>
    `Nothing is clear yet after ${trigger}: no outcome shows a reliable difference.`,
  clearAfter: (trigger, effects, unclearOutcomes) => {
    const rest =
      unclearOutcomes === 0
        ? ""
        : ` Nothing is clear for the other ${unclearOutcomes === 1 ? "outcome" : "outcomes"}.`;
    return `Clear after ${trigger}: ${listed(effects)}.${rest}`;
  },
  onlyAt: ({ text, alone }) =>
    alone === text ? `only ${text}` : `${alone} only`,
  until: ({ until }) => `until ${until}`,
  onlyBetween: (first, last) => `only from ${first.from} until ${last.until}`,
  progressTooEarly: (windowDays, daysLeft) =>
    `Progress compares your first ${String(windowDays)} days with your last ${String(windowDays)} days: ${daysText(daysLeft)} before it can compare.`,
  nothingBetterSince: (since) => `Nothing is clearly better ${since}.`,
  betterSince: (since, texts) => `Better ${since}: ${listed(texts)}.`,
};
