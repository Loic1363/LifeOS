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

const notLoggedDays = (days: number): string =>
  days === 0
    ? ""
    : ` ${count(days, { one: "jour non noté", several: "jours non notés" })}.`;

function standingText(standing: LimitStanding): string {
  switch (standing.kind) {
    case "none":
      return "";
    case "under":
      return ` · reste ${figure(standing.left)}`;
    case "at":
      return " · atteinte";
    case "over":
      return ` · ${figure(standing.over)} de trop`;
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
      `${figure(days)} sur ${count(longestDays, DAY)}`,
    longest: (duration) => `Record ${duration}`,
    longestDates: (duration, dates) => `Record ${duration} · ${dates}`,
    longestYet: "Record actuel",
    freshStart: "Nouveau départ",
    match: (day, time) => `Vous l’égalerez le ${day} à ${time}`,
    noDrink: "Aucun verre noté",
    squareOfDays: (days) => `1 carré = ${count(days, DAY)}`,
  },
  chips: {
    limit: (limit, standing) =>
      `Limite ${figure(limit)}${standingText(standing)}`,
    noLimit: "Sans limite",
    target: (target, met, weeks) =>
      `Objectif ${figure(target)} · atteint ${figure(met)} sur ${figure(weeks)}`,
    noTarget: "Sans objectif",
    average: (value, weeks) => `Moy. ${value} · ${figure(weeks)} sem.`,
    lastDays: (days) => `${figure(days)} derniers jours`,
    square: (amount) => `1 carré = ${amount}`,
  },
  boxes: {
    overLimit: (over, weeks) =>
      `Au-dessus de la limite · ${figure(over)} sur ${count(weeks, WEEK)}`,
    loggedDays: (days) =>
      count(days, { one: "jour noté", several: "jours notés" }),
  },
  weekly: {
    water: "Eau par semaine",
    coffee: "Café par semaine",
    weight: "L’alcool en poids corporel par semaine",
    summary: (period, inAll, thisWeek) =>
      `${period} : ${inAll} en tout, ${thisWeek} cette semaine.`,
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
    lastWeeks: (weeks) =>
      weeks === 1 ? "Dernière semaine" : `${figure(weeks)} dernières semaines`,
  },
  impact: {
    title: "Le poids ce mois-ci",
    lost: "perdus ce mois-ci",
    gained: "pris ce mois-ci",
    unchanged: "sans changement ce mois-ci",
    without: "sans alcool",
    pace: "le mois prochain à ce rythme",
    month: "Alcool ce mois-ci",
    missing: "Il faut plus de pesées pour l’écart et le rythme",
    alcohol: "L’alcool en poids corporel",
    soda: "Le soda en poids corporel",
  },
  matrix: {
    energySince: (day) => `Énergie chaque jour depuis le ${day}`,
    weightSince: (day) => `Poids corporel chaque jour depuis le ${day}`,
    drinkLevels: "1, 2, 3+ verres",
    volume: (energy, volume) => `${energy} (${volume})`,
    alcoholSummary: (
      period,
      { drinks, withDrinks, free, stretch, notLogged },
    ) =>
      `${period} : ${count(drinks, DRINK)} sur ${count(withDrinks, DAY)}, ${count(free, FREE_DAY)}, dont ${figure(stretch)} dans la période en cours.${notLoggedDays(notLogged)}`,
  },
};
