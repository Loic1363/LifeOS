import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const DAY: Noun = { one: "jour", several: "jours" };
const WEEK: Noun = { one: "semaine", several: "semaines" };
const MORNING: Noun = { one: "autre matin", several: "autres matins" };
const WEIGH_IN: Noun = { one: "pesée", several: "pesées" };

const days = (number: number): string => count(number, DAY);
const weeks = (number: number): string => count(number, WEEK);
const otherMornings = (number: number): string => count(number, MORNING);
const weighIns = (number: number): string => count(number, WEIGH_IN);

export const studioBodyTabs: Messages["studioBodyTabs"] = {
  title: "Corps",
  tabList: "Parties du corps",
  loadFailed: "Impossible de charger les poids",
  editGoals: "Modifier les objectifs",
  noWeight:
    "Aucun poids saisi pour l’instant. Saisissez-en un depuis Aujourd’hui.",
  tabs: {
    weight: "Poids",
    plan: "Plan",
    patterns: "Habitudes",
  },
  tabUnits: {
    kg: "kg",
    toGo: "kg restants",
    afterDrinks: "kg après alcool",
    noPairs: "après alcool",
  },
  headlines: {
    on_track: "Dans les temps",
    faster_than_planned: "Plus rapide que prévu",
    catching_up: "En train de rattraper",
    slowing_down: "En ralentissement",
    behind_plan: "En retard sur le plan",
    not_enough_data: "Pas assez de données",
  },
  noPlan: "Pas de plan de poids",
  setGoals: "Définissez vos objectifs",
  noPlanText:
    "Définissez un poids cible et une date dans vos objectifs pour suivre un plan.",
  weeksLeft: (number) =>
    number === 1 ? "1 semaine restante" : `${weeks(number)} restantes`,
  datePassed: "Date cible passée",
  strip: {
    latest: "Dernier poids",
    in30Days: "en 30 jours",
    noChange: "Pas de tendance il y a 30 jours",
    info: "Dernier poids",
    infoText:
      "Votre dernière pesée. L’évolution sur 30 jours est mesurée sur la tendance, la moyenne de vos pesées sur les 7 jours qui finissent chaque jour.",
    lost: "Perdu depuis le début",
    gained: "Pris depuis le début",
    from: (weight) => `depuis ${weight}`,
    toGo: "Reste",
    target: (weight) => `cible ${weight}`,
    noTarget: "Pas de cible",
    plan: "Plan",
  },
  chart: {
    periods: { "30D": "30 j", "90D": "90 j", "1Y": "1 an", All: "Tout" },
    periodNames: {
      "30D": "Les 30 derniers jours",
      "90D": "Les 90 derniers jours",
      "1Y": "Les 12 derniers mois",
      All: "Toutes les pesées",
    },
    periodLabel: "Période",
    since: (month) => `Depuis ${month}`,
    last30: "Les 30 derniers jours",
    last90: "Les 90 derniers jours",
    lastYear: "Les 12 derniers mois",
    info: "Graphique du poids",
    infoText:
      "La ligne est votre tendance : la moyenne de vos pesées sur les 7 jours qui finissent chaque jour. La bande hachurée est le couloir du plan, la ligne pointillée la cible et la ligne en tirets la projection au rythme actuel. Là où la tendance passe au-dessus du couloir, elle devient rouge. Un cercle avec un nombre marque le premier jour où la tendance est passée sous ce poids.",
    target: (weight, date) =>
      date === null ? `Cible ${weight}` : `Cible ${weight} · ${date}`,
    start: (weight) => `Début ${weight}`,
    arrival: (month) => `à ce rythme · ${month}`,
    freshStart: "Nouveau départ",
    notWeighed: "Pas de pesée",
    estimated: (weight) => `Estimé ${weight}`,
    trend: (weight) => `Tendance ${weight}`,
    noTrend: "Pas de tendance",
    corridor: (range) => `Plan ${range}`,
    projection: (weight) => `Projection ${weight}`,
    milestone: (weight) => `Sous ${weight} pour la première fois`,
    summary: (number, from, to) => `${weighIns(number)} du ${from} au ${to}.`,
    noLine: "Pesez-vous quelques jours pour voir la tendance",
  },
  plan: {
    journey: "Parcours",
    journeyInfo: "Parcours",
    journeyText:
      "La part du chemin entre votre poids de départ et votre cible déjà derrière vous, d’après votre dernière pesée.",
    lostOfTotal: (lost, total) => `${lost} sur ${total}`,
    noJourney: "Pas encore de parcours",
    pace: "Rythme, kg par semaine",
    paceInfo: "Rythme",
    paceText:
      "Le rythme actuel est la pente de vos pesées sur les 4 dernières semaines. Le rythme nécessaire est celui qui atteint la cible à sa date à partir d’aujourd’hui.",
    current: "Rythme actuel, 4 semaines",
    paceSummary: (current, needed) =>
      `Rythme actuel ${current}, rythme nécessaire ${needed}.`,
    needed: "Rythme nécessaire",
    faster: (by) => `Plus rapide que nécessaire de ${by} par semaine`,
    slower: (by) => `Plus lent que nécessaire de ${by} par semaine`,
    asNeeded: "Au rythme nécessaire",
    notEnough: "Pas assez de pesées",
    toGo: "Reste",
    targetDate: "Date cible",
    atThisPace: "À ce rythme",
    notAtThisPace: "Pas à ce rythme",
    noTarget: "Pas de cible",
    weekly: "Tendance par semaine, 14 dernières semaines",
    weeklyShown: (number) =>
      number === 1
        ? "Tendance par semaine, dernière semaine"
        : `Tendance par semaine, ${String(number)} dernières semaines`,
    weeklyInfo: "Tendance par semaine",
    weeklyText:
      "L’évolution de la tendance sur chaque semaine, depuis la fin de la semaine précédente. Les semaines au rythme nécessaire ou plus vite sont dans la couleur du corps.",
    weekValue: (change, current) => (current ? `${change} · en cours` : change),
    noWeek: "Pas de tendance cette semaine",
    weeklySummary: (number) =>
      `${weeks(number)} avec une évolution de la tendance, sur les 14 dernières.`,
    noWeekly: "Pas encore assez de pesées pour les évolutions par semaine",
    timeline: "Calendrier",
    start: "Début",
    today: "Aujourd’hui",
    target: "Cible",
  },
  patterns: {
    afterDrinks: "Après un jour avec alcool",
    afterInfo: "Après un jour avec alcool",
    afterText:
      "L’évolution moyenne d’un matin au suivant, après un jour avec au moins une boisson alcoolisée, face aux autres matins. Seules comptent les pesées de deux jours de suite, sur les 12 derniers mois. Cela décrit vos données ; cela n’en donne pas la cause.",
    nextMorning: "le lendemain matin, en moyenne",
    others: (change) => `autres matins ${change}`,
    notEnough: "Pas encore assez de matins",
    weekdays: "Chaque jour de la semaine face à la tendance, 12 semaines",
    weekdaysInfo: "Chaque jour de la semaine",
    weekdaysText:
      "Votre poids de chaque jour de la semaine moins votre tendance ce jour-là, en moyenne sur les 12 dernières semaines. Les jours plus légers que la tendance sont dans la couleur du corps.",
    weekdayValue: (change, number) =>
      `${change} face à la tendance · ${weighIns(number)}`,
    noWeekday: "Aucune pesée ce jour-là",
    weekdaysSummary: (number) =>
      `${count(number, { one: "jour de la semaine", several: "jours de la semaine" })} avec une pesée sur les 12 dernières semaines.`,
    noWeekdays: "Pas assez de pesées sur les 12 dernières semaines",
    lightest: "Jour le plus léger",
    heaviest: "Jour le plus lourd",
    versusTrend: (change) => `${change} face à la tendance`,
    apart: (difference) => `${difference} d’écart`,
    longestRun: "Plus longue série, 12 mois",
    runUnit: (number) => (number === 1 ? "jour" : "jours"),
    noRun: "Aucune pesée en 12 mois",
    matrix: {
      everyDay: "Chaque pesée",
      everyDaySince: (day) => `Chaque pesée depuis le ${day}`,
      notRecorded: "Avant votre première pesée",
      noValue: "Pas de pesée",
      noDays: "Aucun jour à montrer pour l’instant",
      summary: (number, from, to) =>
        `${days(number)} pesés du ${from} au ${to}.`,
      legendLabel: "Pesées",
      weighed: "Pesé",
      afterDrinks: "Pesé après un jour avec alcool",
      afterDrinksDetail: "Après un jour avec alcool",
      infoLabel: "Pesées",
      note: "Un carré plus foncé est une pesée le matin après un jour avec alcool.",
    },
    thisMonth: "Pesées ce mois-ci",
    ofDays: (number) => `sur ${days(number)}`,
    pairs: "Paires de matins",
    pairsNote: (after, other) =>
      `${String(after)} après alcool · ${otherMornings(other)}`,
  },
};
