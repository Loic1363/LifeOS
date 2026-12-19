import { typeset } from "../language/french-typography.js";
import { toolsOf } from "../language/language-tools.js";
import type { InsightWords } from "./insight-words.js";

const { count } = toolsOf("fr");

const EXTREMES = { high: "maximum", low: "minimum" };

const WORDS: InsightWords = {
  periods: {
    night: { one: "nuit", several: "nuits" },
    day: { one: "jour", several: "jours" },
    week: { one: "semaine", several: "semaines" },
    weighIn: { one: "pesée", several: "pesées" },
  },
  units: {
    step: { one: "pas", several: "pas" },
    drink: { one: "verre", several: "verres" },
    day: { one: "jour", several: "jours" },
    cup: { one: "tasse", several: "tasses" },
    rep: { one: "rép.", several: "rép." },
  },
  best: "record",
  extremes: {
    highestLowest: EXTREMES,
    mostFewest: EXTREMES,
    longestShortest: EXTREMES,
    mostLeast: EXTREMES,
  },
  subjects: {
    deepSleep: {
      leading: "Sommeil profond : ",
      following: " de sommeil profond",
    },
  },
  streakSides: {
    above: "au-dessus de votre moyenne",
    below: "en dessous de votre moyenne",
    onPlan: "conformes au plan",
    behindPlan: "en retard sur le plan",
  },
  today: "aujourd’hui",
  yesterday: "hier",
  lastNight: "la nuit dernière",
  onDay: (day) => `le ${day}`,
  thisWeek: "cette semaine",
  lastWeek: "la semaine dernière",
  inWeek: (week) => `en semaine ${String(week)}`,
  afterRecord: (when, word, periods) =>
    ` ${when}, votre ${word} sur ${periods}`,
  afterStreak: (noun, subject, side) => ` ${noun}${subject} d’affilée ${side}`,
  weekOf: (word, subject) => `Votre ${word}${subject} sur `,
  weekWords: {
    high: "semaine la plus haute",
    low: "semaine la plus basse",
    best: "meilleure semaine",
  },
  afterWeeks: " semaines",
  inLine: (periods, noun) =>
    `Proche de votre moyenne sur ${count(periods, noun)} (`,
  afterAverage: (when, periods, noun, average) =>
    ` ${when}, moyenne de ${average} sur ${count(periods, noun)}`,
};

export const FRENCH_INSIGHT_WORDS = typeset(WORDS);
