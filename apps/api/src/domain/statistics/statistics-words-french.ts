import { typeset } from "../language/french-typography.js";
import { type Noun, toolsOf } from "../language/language-tools.js";
import { amountTextsIn } from "./series-wording-builders.js";
import type {
  MomentWording,
  SeriesWording,
  StatisticsWords,
  TargetNoun,
} from "./statistics-words.js";

const { count, figure } = toolsOf("fr");
const { counted, formatted, kilograms, shortNumber } = amountTextsIn("fr");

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
    readingOf: (value) => `${name} de ${amountOf(value)}`,
  };
}

function amountOfSomething(
  something: string,
  none: string,
  amountOf: AmountText,
): SeriesWording {
  return {
    high: `plus ${something}`,
    low: `moins ${something}`,
    plural: false,
    amountOf,
    readingOf: (value) =>
      value === 0 ? none : `${amountOf(value)} ${something}`,
  };
}

function numberOf(one: string, several: string, none: string): SeriesWording {
  return {
    high: `plus de ${several}`,
    low: `moins de ${several}`,
    plural: true,
    amountOf: shortNumber,
    readingOf: (value) =>
      value === 0 ? none : counted(value, { one, several }),
  };
}

const outOfFive: AmountText = (value) => `${shortNumber(value)} sur 5`;

function masculineDay(name: string): MomentWording {
  return {
    text: `le ${name}`,
    alone: `le ${name}`,
    from: `du ${name}`,
    until: `au ${name}`,
  };
}

function night(text: string): MomentWording {
  return { text, alone: text, from: `de ${text}`, until: `à ${text}` };
}

const TARGET_NOUNS: Readonly<Record<TargetNoun, Noun>> = {
  gymSession: { one: "séance de gym", several: "séances de gym" },
  englishEpisode: {
    one: "épisode en anglais",
    several: "épisodes en anglais",
  },
  page: { one: "page", several: "pages" },
  drink: { one: "verre", several: "verres" },
  kilometre: { one: "km", several: "km" },
  newWord: { one: "nouveau mot", several: "nouveaux mots" },
  outing: { one: "sortie", several: "sorties" },
};

const DAY: Noun = { one: "jour", several: "jours" };

function listed(texts: readonly string[]): string {
  return texts.length < 2
    ? texts.join("")
    : `${texts.slice(0, -1).join(", ")} et ${texts.at(-1) ?? ""}`;
}

function sentence(text: string): string {
  return text.endsWith(".") ? text : `${text}.`;
}

const WORDS: StatisticsWords = {
  series: {
    weight: named(
      "poids",
      "un poids plus élevé",
      "un poids plus bas",
      kilograms,
    ),
    sleepScore: named(
      "score de sommeil",
      "un score de sommeil plus élevé",
      "un score de sommeil plus bas",
      formatted("score"),
    ),
    sleepDuration: {
      ...amountOfSomething(
        "de sommeil",
        "aucun sommeil",
        formatted("duration"),
      ),
      high: "une nuit plus longue",
      low: "une nuit plus courte",
    },
    deepSleep: amountOfSomething(
      "de sommeil profond",
      "aucun sommeil profond",
      formatted("duration"),
    ),
    lightSleep: amountOfSomething(
      "de sommeil léger",
      "aucun sommeil léger",
      formatted("duration"),
    ),
    remSleep: amountOfSomething(
      "de sommeil paradoxal",
      "aucun sommeil paradoxal",
      formatted("duration"),
    ),
    awakeTime: {
      high: "plus de temps éveillé dans la nuit",
      low: "moins de temps éveillé dans la nuit",
      highAtMoment: "plus de temps éveillé",
      lowAtMoment: "moins de temps éveillé",
      plural: false,
      amountOf: formatted("duration"),
      readingOf: (value) =>
        value === 0
          ? "aucun temps éveillé"
          : `${formatted("duration")(value)} de temps éveillé`,
    },
    steps: {
      ...numberOf("pas", "pas", "aucun pas"),
      amountOf: formatted("steps"),
      readingOf: formatted("steps"),
    },
    runningDistance: amountOfSomething(
      "de course à pied",
      "aucune course à pied",
      formatted("distance"),
    ),
    restingHeartRate: named(
      "fréquence cardiaque au repos",
      "une fréquence cardiaque au repos plus élevée",
      "une fréquence cardiaque au repos plus basse",
      formatted("heartRate"),
    ),
    stress: named(
      "stress",
      "un stress plus élevé",
      "un stress plus bas",
      formatted("score"),
    ),
    bodyBattery: named(
      "Body Battery",
      "une Body Battery plus élevée",
      "une Body Battery plus basse",
      formatted("score"),
    ),
    alcoholicDrinks: numberOf(
      "verre d’alcool",
      "verres d’alcool",
      "aucun verre d’alcool",
    ),
    coffee: numberOf("café", "cafés", "aucun café"),
    water: amountOfSomething("d’eau", "pas d’eau", formatted("volume")),
    outings: numberOf("sortie", "sorties", "aucune sortie"),
    mood: named(
      "humeur",
      "une meilleure humeur",
      "une humeur plus basse",
      outOfFive,
    ),
    energy: named("énergie", "plus d’énergie", "moins d’énergie", outOfFive),
    gymSets: numberOf("série de gym", "séries de gym", "aucune série de gym"),
    englishTime: amountOfSomething(
      "d’anglais",
      "pas d’anglais",
      formatted("duration"),
    ),
    pagesRead: numberOf("page lue", "pages lues", "aucune page lue"),
    newWords: numberOf("nouveau mot", "nouveaux mots", "aucun nouveau mot"),
  },
  habits: {
    anyAlcoholicDrink: { name: "au moins un verre d’alcool", plural: false },
    severalAlcoholicDrinks: {
      name: "3 verres d’alcool ou plus",
      plural: true,
    },
    severalCoffees: { name: "2 cafés ou plus", plural: true },
    manySteps: { name: `${figure(10_000)} pas ou plus`, plural: true },
    run: { name: "une course", plural: false },
    gymSession: { name: "une séance de gym", plural: false },
    outing: { name: "une sortie", plural: false },
    englishTime: { name: "du temps d’anglais", plural: false },
    pagesRead: { name: "des pages lues", plural: true },
    shortNight: { name: "une nuit de moins de 6 heures", plural: false },
  },
  differenceUnits: {
    kilograms: { one: "kg", several: "kg" },
    score: { one: "point", several: "points" },
    seconds: { one: "min", several: "min" },
    steps: { one: "pas", several: "pas" },
    metres: { one: "km", several: "km" },
    beatsPerMinute: { one: "bpm", several: "bpm" },
    drinks: { one: "verre", several: "verres" },
    cups: { one: "tasse", several: "tasses" },
    millilitres: { one: "L", several: "L" },
    outings: { one: "sortie", several: "sorties" },
    outOfFive: { one: "sur 5", several: "sur 5" },
    sets: { one: "série", several: "séries" },
    pages: { one: "page", several: "pages" },
    words: { one: "mot", several: "mots" },
  },
  delays: {
    sameDay: "le même jour",
    followingDay: "le jour suivant",
    nextDay: "le lendemain",
    nextNight: "la nuit suivante",
    oneDayLater: "un jour plus tard",
  },
  bestDayMoments: {
    dayBefore: "la veille",
    sameNight: "la même nuit",
    nightBefore: "la nuit précédente",
    followingDay: "le jour suivant",
    sameDay: "le même jour",
  },
  dayMoments: [
    masculineDay("jour même"),
    masculineDay("lendemain"),
    masculineDay("surlendemain"),
    masculineDay("troisième jour"),
  ],
  nightMoments: [
    night("la nuit qui suit"),
    night("la deuxième nuit"),
    night("la troisième nuit"),
    night("la quatrième nuit"),
  ],
  listed,
  interval: (low, high, unit) =>
    `de ${low} à ${high}${unit === null ? "" : ` ${unit}`}`,
  goWith: (leading, plural, following) =>
    `${leading} ${plural ? "vont" : "va"} de pair avec ${following}`,
  since: (day) => `depuis le ${day}`,
  overLastDays: (days) => `sur les ${figure(days)} derniers jours`,
  overPeriod: (period, clause, delay) => `${period}, ${clause} ${delay}.`,
  lastNightReading: (reading) => sentence(`La nuit dernière : ${reading}`),
  yesterdayReading: (reading) => sentence(`Hier : ${reading}`),
  recentAverage: (days, recent, usual, period) =>
    sentence(
      `${figure(days)} derniers jours, moyenne par jour : ${recent}, contre ${usual} ${period}`,
    ),
  milestone: (thresholdKg, remainingKg, weeks) =>
    `Prochain palier de poids : ${figure(thresholdKg)} kg, encore ${figure(remainingKg)} kg, dans environ ${count(weeks, { one: "semaine", several: "semaines" })} à votre rythme actuel.`,
  weeklyTarget: (target, noun) =>
    `Votre objectif de la semaine : ${counted(target, TARGET_NOUNS[noun])}.`,
  weeklyMaximum: (drinks) =>
    `Votre maximum de la semaine : ${counted(drinks, TARGET_NOUNS.drink)}.`,
  targetWeight: (target) => `Votre poids visé : ${figure(target)} kg.`,
  weekSoFar: (amount, target, noun) =>
    `Cette semaine, pour l’instant : ${counted(amount, TARGET_NOUNS[noun])} sur ${shortNumber(target)}.`,
  weekSoFarAtMost: (drinks, limit) =>
    `Cette semaine, pour l’instant : ${counted(drinks, TARGET_NOUNS.drink)} sur ${shortNumber(limit)} au maximum.`,
  habitNotReady: (days, measureDays) =>
    `Rien n’est net pour l’instant. Une habitude est comparée dès qu’elle compte ${figure(days)} jours avec et ${figure(days)} jours sans, et la mesure ${figure(measureDays)} jours avec une valeur.`,
  noHabitClear:
    "Rien n’est net pour l’instant : aucune habitude ne va de pair avec un écart fiable.",
  favorable: "Favorable",
  unfavorable: "Défavorable",
  labelled: (label, text) => `${label} : ${text}.`,
  clearest: (texts) => `Le plus net : ${listed(texts)}.`,
  withDifference: (text, difference) => `${text} (${difference})`,
  bestDayNames: {
    mood: "humeur",
    energy: "énergie",
    sleepScore: "score de sommeil",
  },
  bestAgainstWorst: (name, best, worst, differences) =>
    `Les jours où votre ${name} est à ${figure(best)} ou plus, par rapport à ${figure(worst)} ou moins : ${listed(differences)}.`,
  noSeriesClear:
    "Rien n’est net pour l’instant : aucune mesure ne diffère de façon fiable entre vos meilleurs et vos moins bons jours.",
  daysTooAlike:
    "Rien n’est net pour l’instant : vos jours se ressemblent trop pour distinguer les meilleurs des moins bons.",
  tooFewBestDays: (minimumDays, daysNeeded) =>
    `Rien n’est net pour l’instant. Il faut ${figure(minimumDays)} jours avec une valeur pour comparer les meilleurs et les moins bons jours : encore ${count(daysNeeded, DAY)}.`,
  aftermathNotReady: (days, measureDays) =>
    `Rien n’est net pour l’instant. Un jour après le déclencheur est comparé dès qu’il compte ${figure(days)} jours, face à ${figure(days)} jours de référence, et sa mesure ${figure(measureDays)} jours avec une valeur.`,
  nothingClearAfter: (trigger) =>
    `Rien n’est net pour l’instant après ${trigger} : aucune mesure ne montre d’écart fiable.`,
  clearAfter: (trigger, effects, unclearOutcomes) => {
    const rest =
      unclearOutcomes === 0
        ? ""
        : ` Rien n’est net pour ${unclearOutcomes === 1 ? "l’autre mesure" : "les autres mesures"}.`;
    return `Net après ${trigger} : ${listed(effects)}.${rest}`;
  },
  onlyAt: ({ alone }) => `seulement ${alone}`,
  until: ({ until }) => `jusqu’${until}`,
  onlyBetween: (first, last) => `seulement ${first.from} ${last.until}`,
  progressTooEarly: (windowDays, daysLeft) =>
    `La progression compare vos ${figure(windowDays)} premiers jours à vos ${figure(windowDays)} derniers jours : encore ${count(daysLeft, DAY)} avant de pouvoir comparer.`,
  nothingBetterSince: (since) =>
    sentence(`Rien ne va nettement mieux ${since}`),
  betterSince: (since, texts) => `Mieux ${since} : ${listed(texts)}.`,
};

export const FRENCH_STATISTICS_WORDS = typeset(WORDS);
