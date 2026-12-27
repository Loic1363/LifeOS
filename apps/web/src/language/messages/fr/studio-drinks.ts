import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count, figure } = toolsOf("fr");

const DRINK: Noun = { one: "verre", several: "verres" };
const COFFEE: Noun = { one: "café", several: "cafés" };
const FREE_DAY: Noun = {
  one: "jour sans alcool",
  several: "jours sans alcool",
};
const LOGGED_DAY: Noun = { one: "jour noté", several: "jours notés" };
const WEEK: Noun = { one: "semaine", several: "semaines" };

const notLoggedDays = (days: number): string =>
  days === 0
    ? ""
    : ` ${count(days, { one: "jour non noté", several: "jours non notés" })}.`;

export const studioDrinks: Messages["studioDrinks"] = {
  title: "Boissons",
  loadFailed: "Les boissons n’ont pas pu être chargées",
  editLastDrink: "Modifier le dernier verre",
  editGoals: "Modifier les objectifs",
  charts: {
    drinks: "Verres par semaine",
    alcoholFree: "Jours sans alcool par semaine",
    energy: "Énergie de l’alcool par semaine",
    water: "Eau par jour",
    coffee: "Café par jour",
    soda: "Soda par jour",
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
    free: "Sans alcool",
    drinks: (drinks) => count(drinks, DRINK),
    notLogged: "Non noté",
    water: (volume) => `${volume} d’eau`,
    coffees: (coffees) => count(coffees, COFFEE),
  },
  matrix: {
    everyDay: "Chaque jour",
    since: (day) => `Chaque jour depuis le ${day}`,
    legend: "Sens des carrés",
    currentStretch: "Période en cours",
    less: "Moins",
    more: "Plus",
    energyParts: (alcohol, soda) => `alcool ${alcohol}, soda ${soda}`,
    amountSummary: (
      period,
      { total, highest, withAmount, logged, notLogged },
    ) =>
      `${period} : ${total} en tout, sur ${figure(withAmount)} des ${count(logged, LOGGED_DAY)}, ${highest} au maximum par jour.${notLoggedDays(notLogged)}`,
  },
};
