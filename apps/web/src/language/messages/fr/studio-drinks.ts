import { toolsOf, type Noun } from "../../language-tools";
import type { SentencePart } from "../../sentence";
import type { Messages } from "../en";
import type { DayAmounts, LimitStanding } from "../en/studio-drinks";

const { count, figure } = toolsOf("fr");

const DRINK: Noun = { one: "verre", several: "verres" };
const COFFEE: Noun = { one: "café", several: "cafés" };
const FREE_DAY: Noun = {
  one: "jour sans alcool",
  several: "jours sans alcool",
};
const DAY: Noun = { one: "jour", several: "jours" };
const LOGGED_DAY: Noun = { one: "jour noté", several: "jours notés" };
const WEEK: Noun = { one: "semaine", several: "semaines" };

const notLoggedDays = (days: number): string =>
  days === 0
    ? ""
    : ` ${count(days, { one: "jour non noté", several: "jours non notés" })}.`;

function amountsOf({ water, coffees }: DayAmounts): readonly SentencePart[] {
  const amounts: SentencePart[] = [
    ...(water === null
      ? []
      : [{ pill: `${water} d’eau`, tone: "neutral" } as const]),
    ...(coffees === 0
      ? []
      : [{ pill: count(coffees, COFFEE), tone: "neutral" } as const]),
  ];
  return amounts.flatMap((amount, index) =>
    index === 0 ? [amount] : [" et ", amount],
  );
}

function withAmounts(amounts: DayAmounts): readonly SentencePart[] {
  const parts = amountsOf(amounts);
  return parts.length === 0 ? [] : [" avec ", ...parts];
}

function freeDays(days: number): SentencePart {
  return { pill: count(days, FREE_DAY), tone: "green", sign: "done" };
}

function streak(duration: string): SentencePart {
  return {
    pill: `sans alcool depuis ${duration}`,
    tone: "coral",
    sign: "streak",
  };
}

function standingText(standing: LimitStanding): string {
  switch (standing.kind) {
    case "none":
      return " cette semaine.";
    case "under":
      return ` cette semaine, ${figure(standing.left)} de moins que votre limite.`;
    case "at":
      return " cette semaine, pile votre limite.";
    case "over":
      return ` cette semaine, ${figure(standing.over)} de plus que votre limite.`;
  }
}

const sentences: Messages["studioDrinks"]["sentences"] = {
  noDrinkYet: (days) => [
    "Aucun verre d’alcool n’est encore noté. Vous comptez ",
    freeDays(days),
    " cette semaine.",
  ],
  streak: (duration, days) => [
    "Vous êtes ",
    streak(duration),
    " et comptez ",
    freeDays(days),
    " cette semaine.",
  ],
  bestStreak: (duration, days, weeks) => [
    "Vous êtes ",
    streak(duration),
    " et comptez ",
    freeDays(days),
    ` cette semaine, votre meilleur résultat en ${figure(weeks)} semaines.`,
  ],
  longestStreak: (duration, days) => [
    "Vous êtes ",
    streak(duration),
    ", votre plus longue période, et comptez ",
    freeDays(days),
    " cette semaine.",
  ],
  freshStart: (duration, days) => [
    "Vous êtes ",
    streak(duration),
    ", c’est-à-dire depuis votre nouveau départ, et comptez ",
    freeDays(days),
    " cette semaine.",
  ],
  shortStreak: (duration, amounts) => [
    "Vous êtes ",
    streak(duration),
    ...withAmounts(amounts),
    " aujourd’hui.",
  ],
  recentDrink: (time, days) => [
    "Votre dernier verre remonte à ",
    { pill: time, tone: "coral" },
    ". Vous comptez ",
    freeDays(days),
    " cette semaine.",
  ],
  drinksToday: (drinks, weekDrinks, standing) => [
    "Vous avez bu ",
    { pill: count(drinks, DRINK), tone: "coral" },
    " aujourd’hui et ",
    {
      pill: figure(weekDrinks),
      tone: standing.kind === "over" ? "coral" : "neutral",
    },
    standingText(standing),
  ],
  pastDrinks: (day, drinks, amounts) => [
    `Le ${day}, vous avez bu `,
    { pill: count(drinks, DRINK), tone: "coral" },
    ...withAmounts(amounts),
    ".",
  ],
  pastFree: (day, amounts) => [
    `Le ${day} était `,
    { pill: "sans alcool", tone: "green", sign: "done" },
    ...withAmounts(amounts),
    ".",
  ],
  pastNotLogged: (day) => [`Rien n’est noté pour le ${day}.`],
  todayNotLogged: "Rien n’est encore noté aujourd’hui.",
};

export const studioDrinks: Messages["studioDrinks"] = {
  title: "Boissons",
  loadFailed: "Les boissons n’ont pas pu être chargées",
  views: {
    overview: "Aperçu",
    drinks: "Verres",
    alcoholFree: "Jours sans alcool",
    energy: "Énergie",
    water: "Eau",
    coffee: "Café",
    soda: "Soda",
    weight: "Poids",
  },
  sections: {
    alcohol: "Alcool",
    otherDrinks: "Autres boissons",
    body: "Corps",
    alcoholThisMonth: "Alcool, ce mois-ci",
    otherDrinksToday: "Autres boissons, aujourd’hui",
    bodyThisMonth: "Corps, ce mois-ci",
  },
  editLastDrink: "Modifier le dernier verre",
  editGoals: "Modifier les objectifs",
  strip: {
    label: "Choisir un jour",
    drinks: (day, drinks) => `${day} : ${count(drinks, DRINK)}`,
    free: (day) => `${day} : sans alcool`,
    notLogged: (day) => `${day} : non noté`,
  },
  sentences,
  charts: {
    drinks: "Verres par semaine",
    alcoholFree: "Jours sans alcool par semaine",
    energy: "Énergie de l’alcool par semaine",
    water: "Eau par jour",
    coffee: "Café par jour",
    soda: "Soda par jour",
    limit: (limit) => `Limite ${figure(limit)}`,
    target: (target) => `Objectif ${figure(target)}`,
    averageOver: (average, over) => `${average} en moyenne ${over}`,
    totalOver: (total, over) => `${total} ${over}`,
    beer: (drinks, volume) => `${drinks} · ${volume} de bière`,
    freeDays: (days, logged) => `${count(days, FREE_DAY)} · ${logged} notés`,
    equivalent: (energy, weight) => `${energy} · ${weight}`,
  },
  summaries: {
    weeks: (weeks, from, to) => `${count(weeks, WEEK)} du ${from} au ${to}`,
    days: (days, from, to) => `${figure(days)} jours du ${from} au ${to}`,
    drinks: (period, latest) => `${period} : cette semaine, ${latest}.`,
    averageDrinks: (average, over) =>
      `En moyenne ${average} verres d’alcool par semaine ${over}.`,
    limit: (limit, over, weeks) =>
      `Le maximum par semaine est de ${limit} ; ${figure(over)} des ${count(weeks, WEEK)} affichées au-dessus.`,
    noLimit: "Aucun maximum par semaine n’est fixé.",
    alcoholFree: (period, latest) =>
      `${period} : cette semaine, ${count(latest, FREE_DAY)}.`,
    averageAlcoholFree: (average, over) =>
      `En moyenne ${average} jours sans alcool par semaine ${over}.`,
    target: (target, reached, weeks) =>
      `L’objectif par semaine est de ${target} ; ${figure(reached)} des ${count(weeks, WEEK)} affichées à l’objectif.`,
    noTarget: "Aucun objectif par semaine n’est fixé.",
    energy: (period, total, latest) =>
      `${period} : ${total} venant de l’alcool en tout. Cette semaine, ${latest}.`,
    water: (period, average, over) =>
      `${period} : en moyenne ${average} d’eau par jour ${over}.`,
    coffee: (period, total) => `${period} : ${total} de café en tout.`,
    soda: (period, total) => `${period} : ${total} de soda en tout.`,
    none: "Aucune donnée sur cette période.",
  },
  week: {
    title: "Cette semaine, jour par jour",
    titleOfPast: "Cette semaine-là, jour par jour",
    range: (from, to) => `${from} au ${to}`,
    free: "Sans alcool",
    drinks: (drinks) => count(drinks, DRINK),
    notLogged: "Non noté",
    water: (volume) => `${volume} d’eau`,
    coffees: (coffees) => count(coffees, COFFEE),
  },
  ring: {
    title: "Sans alcool",
    toMatch: (rest, longest, dates) =>
      `Encore ${rest} pour égaler votre plus longue période : ${longest} (${dates}).`,
    longestYet: (dates) => `Votre plus longue période (${dates}).`,
    noDrink: "Aucun verre noté",
  },
  month: {
    soFar: (month) => `${month} à ce jour`,
    drinks: "Verres",
    change: (change, previous, day) =>
      `${change}, contre ${previous} au ${day}`,
    alcoholFree: "Jours sans alcool",
    ofLogged: (logged) => `sur ${logged} notés`,
    energy: "Énergie de l’alcool",
    bodyWeight: (weight) => `${weight} de poids corporel`,
    units: "Unités standard",
    sugary: "Boissons sucrées",
  },
  period: {
    weekly: "Chiffres par semaine",
    days: (days) => `${figure(days)} derniers jours`,
    average: "Moyenne",
    perWeek: (amount) => `${amount} par semaine`,
    perDay: (amount) => `${amount} par jour`,
    thisWeek: "Cette semaine",
    thisMonth: "Ce mois-ci",
    today: "Aujourd’hui",
    total: "En tout",
    highest: "Maximum",
    overLimit: "Semaines au-dessus de la limite",
    atTarget: "Semaines à l’objectif",
    limit: "Limite par semaine",
    target: "Objectif par semaine",
    notSet: "Non fixé",
    ofWeeks: (some, weeks) => `${figure(some)} sur ${count(weeks, WEEK)}`,
    todayOnly: (today) => `${today} aujourd’hui`,
    todayAndAverage: (today, average, over) =>
      `${today} aujourd’hui, ${average} en moyenne ${over}`,
    todayAndHighest: (today, highest) =>
      `${today} aujourd’hui, ${highest} au maximum`,
  },
  impact: {
    title: "Effet sur le poids",
    month: "Alcool ce mois-ci",
    without: "Sans lui",
    insteadOf: (weight) => `au lieu de ${weight}`,
    pace: "À ce rythme",
    nextMonth: "le mois prochain",
    equivalents: "L’énergie en poids corporel",
    alcohol: "Alcool",
    soda: "Soda",
    missing:
      "L’évolution sans alcool et le rythme demandent plus de poids notés et plus de jours.",
  },
  matrix: {
    everyDay: "Chaque jour",
    since: (day) => `Chaque jour depuis le ${day}`,
    energySince: (day) =>
      `Énergie de l’alcool et du soda, chaque jour depuis le ${day}`,
    legend: "Sens des carrés",
    drinkLevels: "1, 2, 3 verres ou plus",
    currentStretch: "Période en cours",
    withDrinks: "Avec de l’alcool",
    less: "Moins",
    more: "Plus",
    energyParts: (alcohol, soda) => `alcool ${alcohol}, soda ${soda}`,
    drinksSummary: (period, { drinks, withDrinks, free, notLogged }) =>
      `${period} : ${count(drinks, DRINK)} sur ${count(withDrinks, DAY)}, ${count(free, FREE_DAY)}.${notLoggedDays(notLogged)}`,
    alcoholFreeSummary: (period, { free, stretch, withDrinks, notLogged }) =>
      `${period} : ${count(free, FREE_DAY)}, dont ${figure(stretch)} dans la période en cours, et ${count(withDrinks, DAY)} avec de l’alcool.${notLoggedDays(notLogged)}`,
    amountSummary: (
      period,
      { total, highest, withAmount, logged, notLogged },
    ) =>
      `${period} : ${total} en tout, sur ${figure(withAmount)} des ${count(logged, LOGGED_DAY)}, ${highest} au maximum par jour.${notLoggedDays(notLogged)}`,
  },
  dots: {
    legend: "Sens des points",
    oneDrink: "Un verre",
    over: (limit) => `Au-dessus de la limite de ${figure(limit)}`,
    fullIsLimit: (drinks) =>
      `Colonne pleine : ${count(drinks, DRINK)}, la limite`,
    fullColumn: (drinks) => `Colonne pleine : ${count(drinks, DRINK)}`,
  },
  timerTitle: "Période en cours",
};
