import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const DAY: Noun = { one: "jour", several: "jours" };
const RUN: Noun = { one: "course", several: "courses" };
const WEEK: Noun = { one: "semaine", several: "semaines" };

const days = (number: number): string => count(number, DAY);
const runs = (number: number): string => count(number, RUN);
const weeks = (number: number): string => count(number, WEEK);

const inProgress = (current: boolean, text: string): string =>
  current ? `${text} · en cours` : text;

export const studioActivityTabs: Messages["studioActivityTabs"] = {
  title: "Activité",
  tabList: "Parties de l’activité",
  loadFailed: "Impossible de charger les données d’activité",
  noData:
    "Pas encore de données Garmin. Synchronisez Garmin pour les importer.",
  tabs: {
    steps: "Pas",
    running: "Course",
  },
  tabUnits: {
    stepsToday: "pas aujourd’hui",
    ofGoal: (goal) => `sur ${goal} cette semaine`,
    kilometres: "km cette semaine",
  },
  matrix: {
    everyDay: "Chaque jour",
    everyDaySince: (day) => `Chaque jour depuis le ${day}`,
    notRecorded: "Pas encore enregistré",
    noDays: "Aucun jour à montrer pour l’instant",
    summary: (number, from, to) =>
      `${days(number)} avec des pas du ${from} au ${to}.`,
    infoLabel: "Niveaux des jours",
  },
  steps: {
    today: "Aujourd’hui",
    unit: () => "pas",
    segments: (steps, reference) =>
      `${steps} pas aujourd’hui, sur une référence de ${reference}`,
    referenceInfo: "Référence des segments",
    referenceText: (reference, segment) =>
      `Chaque segment vaut ${segment} pas, jusqu’à une référence fixe de ${reference} pas. Aucun objectif de pas n’est enregistré.`,
    versusAverage: "par rapport à la moyenne sur 30 jours",
    noAverage: "Pas encore de moyenne sur 30 jours",
    noToday: "Aucun pas enregistré aujourd’hui",
    noSteps: "Aucun pas enregistré",
    matrixKey: {
      label: "Pas d’un jour",
      below: (steps) => `Moins de ${steps}`,
      between: (low, high) => `De ${low} à ${high}`,
      atLeast: (steps) => `${steps} ou plus`,
    },
    averageLabel: "Par jour, 30 jours",
    best: "Meilleur jour, 30 jours",
    atReference: (reference) => `Jours à ${reference} ou plus`,
    ofDays: (number) => `sur ${String(number)}`,
    noFigure: "Aucun pas sur ces 30 jours",
    averageNote: (number) => `sur ${days(number)}`,
    perDay: "Pas par jour, 30 jours",
    perDayInfo: "Pas par jour",
    perDayText:
      "Chaque point est un jour ; aujourd’hui compte ses pas jusqu’ici. La ligne en pointillé est la moyenne des 7 jours qui finissent ce jour-là.",
    perDaySummary: (number, average) =>
      `${days(number)} avec des pas, ${average} par jour en moyenne.`,
    noPerDay: "Aucun pas sur ces 30 jours",
    dayValue: (steps, average) =>
      average === null ? steps : `${steps} · moyenne sur 7 jours ${average}`,
    byWeekday: "Selon le jour, 12 semaines",
    byWeekdayInfo: "Pas par jour de la semaine",
    byWeekdayText:
      "La moyenne des pas de chaque jour de la semaine sur les 12 semaines avant aujourd’hui, en milliers. Les deux plus hautes sont les plus vives.",
    byWeekdaySummary: (best) =>
      `Sur 12 semaines, le ${best.toLowerCase()} compte le plus de pas en moyenne.`,
    weekdayValue: (steps, number) => `${steps} en moyenne sur ${days(number)}`,
    noWeekday: "Aucun pas sur ces 12 semaines",
    thousands: (value) => `${value} k`,
  },
  running: {
    thisWeek: "Cette semaine",
    ofGoal: (goal) => `sur ${goal}`,
    segments: (kilometres, goal) =>
      `${kilometres} cette semaine, objectif ${goal}`,
    left: (kilometres) => `Encore ${kilometres}`,
    reached: "Objectif atteint",
    weeksAtGoal: (number, of) =>
      `${String(number)} des ${weeks(of)} précédentes à l’objectif`,
    goalInfo: "Objectif de la semaine",
    goalText:
      "Les semaines vont du lundi au dimanche. Chaque segment vaut un cinquième de l’objectif de course de la semaine. Les semaines à l’objectif comptent les semaines terminées avant celle-ci.",
    noGoalInfo: "Cette semaine",
    noGoalText:
      "Les semaines vont du lundi au dimanche. Aucun objectif de course n’est fixé, il n’est donc pas montré.",
    perWeek: "Kilomètres par semaine",
    perWeekInfo: "Kilomètres par semaine",
    perWeekText: (goal) =>
      goal === null
        ? "Chaque barre est une semaine du lundi au dimanche. La semaine en cours est entourée tant qu’elle n’est pas finie."
        : `Chaque barre est une semaine du lundi au dimanche ; les semaines à l’objectif de ${goal} sont les plus vives. La ligne en pointillé est l’objectif. La semaine en cours est entourée tant qu’elle n’est pas finie.`,
    perWeekSummary: (number, average) =>
      `${weeks(number)}, ${average} par semaine en moyenne.`,
    weekValue: (kilometres, number, current) =>
      inProgress(current, `${kilometres} · ${runs(number)}`),
    noWeeks: "Aucune course sur ces semaines",
    thisMonth: (month) => `Courses en ${month}`,
    monthNote: (kilometres) => kilometres,
    pace: "Allure, 10 dernières courses",
    paceNote: (number) => `sur ${runs(number)}`,
    longest: "Plus longue course, 12 mois",
    noRun: "Aucune course sur 12 mois",
    latest: "Dernières courses",
    latestInfo: "Dernières courses",
    latestText:
      "Les 6 dernières courses, la plus récente d’abord : distance, allure et fréquence cardiaque moyenne. Les barres comparent leurs distances.",
    runValue: (date, distance, pace, heart) =>
      `${date} · ${distance} · ${pace} · ${heart}`,
    noHeartRate: "sans fréquence cardiaque",
    score: "Score",
    criterion: "Critère course",
    criterionInfo: "Critère course",
    criterionText:
      "La part course du pilier Santé du score d’évolution, d’après la distance courue face à l’objectif de la semaine.",
    ofMaximum: (maximum) => `sur ${String(maximum)}`,
    criterionReading: (points, maximum) =>
      `${String(points)} points sur ${String(maximum)}`,
    noCriterion: "Pas encore de score",
    heartRate: "Fréquence en course",
    heartRateNote: (number) =>
      number === 1 ? "dernière course" : `${String(number)} dernières courses`,
    noHeart: "Pas de fréquence cardiaque sur ces courses",
  },
};
