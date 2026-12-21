import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";
import type { LimitStanding } from "../en/studio-drinks";

const { count, figure } = toolsOf("fr");

const DRINK: Noun = { one: "verre", several: "verres" };
const FREE_DAY: Noun = {
  one: "jour sans alcool",
  several: "jours sans alcool",
};
const DAY: Noun = { one: "jour", several: "jours" };
const WEEK: Noun = { one: "semaine", several: "semaines" };

const ended = (text: string): string =>
  text.endsWith(".") ? text : `${text}.`;

const notLoggedDays = (days: number): string =>
  days === 0
    ? ""
    : ` ${count(days, { one: "jour non noté", several: "jours non notés" })}.`;

function standingText(standing: LimitStanding): string {
  switch (standing.kind) {
    case "none":
      return "";
    case "under":
      return `, ${figure(standing.left)} de moins que votre limite`;
    case "at":
      return ", pile votre limite";
    case "over":
      return `, ${figure(standing.over)} de plus que votre limite`;
  }
}

export const studioDrinksTabs: Messages["studioDrinksTabs"] = {
  tabList: "Rubriques de Boissons",
  tabs: {
    alcohol: "Alcool",
    water: "Eau",
    coffee: "Café",
    energy: "Énergie",
    weight: "Poids",
  },
  tabUnits: {
    without: "sans",
    noDrink: "aucun verre",
    today: "aujourd’hui",
    kilocalories: "kcal ce mois-ci",
    fromAlcohol: "dus à l’alcool",
  },
  noDrinkToEdit:
    "Aucun verre d’alcool n’est encore noté : il n’y en a pas à modifier.",
  counter: {
    title: "Sans alcool depuis",
    toMatch: (days, longestDays) =>
      `${figure(days)} sur ${count(longestDays, DAY)}.`,
    longest: (duration, dates) =>
      `Votre plus longue période a duré ${duration} (${dates})`,
    match: (day, time) => ` ; vous l’égalerez le ${day} à ${time}.`,
    longestYet: (since) => ended(`Votre plus longue période, ${since}`),
    noDrink: "Aucun verre noté",
    squareOfDays: (days) => `Un carré vaut ${count(days, DAY)}.`,
  },
  lines: {
    dot: "Un point est un verre.",
    fullColumnIsLimit: (limit) =>
      `Une colonne pleine est votre limite de ${figure(limit)}`,
    limit: (limit) => `Votre limite est de ${figure(limit)}`,
    overLimit: (over, weeks) =>
      over === 0
        ? `, tenue sur les ${figure(weeks)} semaines.`
        : ` ; ${figure(over)} sur ${count(weeks, WEEK)} au-dessus, plus marqué.`,
    noLimit: "Limite par semaine : non fixée.",
    squareIsDay: "Un carré est un jour.",
    target: (target, reached, weeks) =>
      `Votre objectif de ${figure(target)}, le trait, est atteint sur ${figure(reached)} des ${count(weeks, WEEK)}.`,
    noTarget: "Objectif par semaine : non fixé.",
    thisWeek: (value, standing) =>
      `Cette semaine ${value}${standingText(standing)}.`,
    average: (average, over) => `${average} par semaine en moyenne ${over}.`,
    square: (amount) => `Un carré vaut ${amount}.`,
    lastDays: (days) => `${figure(days)} derniers jours.`,
  },
  month: {
    drinks: (month) => `Verres en ${month}`,
    previous: (previous, day) => `contre ${previous} au ${day}`,
    alcoholFree: "Jours sans alcool",
    ofLogged: (logged) => `sur ${logged} notés`,
    freeThisWeek: (days) => `${figure(days)} cette semaine`,
    bestInWeeks: (weeks) => `record sur ${figure(weeks)} semaines`,
    energy: "Énergie de l’alcool",
    energyIn: (month) => `Énergie de l’alcool en ${month}`,
    bodyWeight: (weight) => `${weight} de poids corporel`,
    units: (units) => `${units} unités standard`,
    sugary: "Boissons sucrées ce mois-ci",
  },
  period: {
    average: "Moyenne par jour",
    thisWeek: "Cette semaine",
    today: "Aujourd’hui",
    total: "En tout",
    highest: "Maximum",
  },
  impact: {
    title: "Le poids ce mois-ci",
    lost: "perdus ce mois-ci",
    gained: "pris ce mois-ci",
    unchanged: "sans changement ce mois-ci",
    without: "sans alcool",
    pace: "le mois prochain à ce rythme",
    month: "Alcool ce mois-ci",
    ofBodyWeight:
      "C’est le poids corporel que représente l’énergie de l’alcool.",
    alcohol: "L’alcool en poids corporel",
    soda: "Le soda en poids corporel",
  },
  matrix: {
    weightSince: (day) =>
      `Poids corporel dû à l’alcool et au soda, chaque jour depuis le ${day}`,
    volume: (energy, volume) => `${energy} (${volume})`,
    alcoholSummary: (
      period,
      { drinks, withDrinks, free, stretch, notLogged },
    ) =>
      `${period} : ${count(drinks, DRINK)} sur ${count(withDrinks, DAY)}, ${count(free, FREE_DAY)}, dont ${figure(stretch)} dans la période en cours.${notLoggedDays(notLogged)}`,
  },
};
