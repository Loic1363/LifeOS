import type { InsightWords } from "./insight-words.js";

export const ENGLISH_INSIGHT_WORDS: InsightWords = {
  periods: {
    night: { one: "night", several: "nights" },
    day: { one: "day", several: "days" },
    week: { one: "week", several: "weeks" },
    weighIn: { one: "weigh-in", several: "weigh-ins" },
  },
  units: {
    step: { one: "step", several: "steps" },
    drink: { one: "drink", several: "drinks" },
    day: { one: "day", several: "days" },
    cup: { one: "cup", several: "cups" },
    rep: { one: "rep", several: "reps" },
  },
  best: "best",
  extremes: {
    highestLowest: { high: "highest", low: "lowest" },
    mostFewest: { high: "most", low: "fewest" },
    longestShortest: { high: "longest", low: "shortest" },
    mostLeast: { high: "most", low: "least" },
  },
  subjects: {
    deepSleep: { leading: "Deep sleep ", following: " of deep sleep" },
  },
  streakSides: {
    above: "above your average",
    below: "below your average",
    onPlan: "on plan",
    behindPlan: "behind plan",
  },
  today: "today",
  yesterday: "yesterday",
  lastNight: "last night",
  onDay: (day) => `on ${day}`,
  thisWeek: "this week",
  lastWeek: "last week",
  inWeek: (week) => `in week ${String(week)}`,
  afterRecord: (when, word, periods) => ` ${when}, your ${word} in ${periods}`,
  afterStreak: (noun, subject, side) => ` ${noun}${subject} ${side} in a row`,
  weekOf: (word, subject) => `Your ${word} week${subject} in `,
  weekWords: { high: "highest", low: "lowest", best: "best" },
  afterWeeks: " weeks",
  inLine: (periods, noun) =>
    `In line with your ${String(periods)}-${noun.one} average (`,
  afterAverage: (when, periods, noun, average) =>
    ` ${when}, ${String(periods)}-${noun.one} average ${average}`,
};
