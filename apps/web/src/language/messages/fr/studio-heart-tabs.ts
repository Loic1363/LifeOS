import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const DAY: Noun = { one: "jour", several: "jours" };
const WEEK: Noun = { one: "semaine", several: "semaines" };
const MORNING: Noun = { one: "matin", several: "matins" };

const days = (number: number): string => count(number, DAY);
const weeks = (number: number): string => count(number, WEEK);
const mornings = (number: number): string => count(number, MORNING);

const inProgress = (current: boolean, text: string): string =>
  current ? `${text} · en cours` : text;

export const studioHeartTabs: Messages["studioHeartTabs"] = {
  title: "Cœur",
  tabList: "Parties du cœur",
  loadFailed: "Impossible de charger les données du cœur",
  noData:
    "Pas encore de données Garmin. Synchronisez Garmin pour les importer.",
  tabs: {
    resting: "Repos",
    stress: "Stress",
    bodyBattery: "Body Battery",
  },
  tabUnits: {
    bpm: "bpm",
    yesterday: "hier",
    lowYesterday: (low) => `min ${String(low)} hier`,
    high: "max aujourd’hui",
  },
  matrix: {
    everyDay: "Chaque jour",
    everyDaySince: (day) => `Chaque jour depuis le ${day}`,
    notRecorded: "Pas encore enregistré",
    noDays: "Aucun jour à montrer pour l’instant",
    summary: (number, from, to) =>
      `${days(number)} enregistrés du ${from} au ${to}.`,
    infoLabel: "Niveaux des jours",
  },
  versusAverage: "par rapport à la moyenne sur 30 jours",
  noAverage: "Pas encore de moyenne sur 30 jours",
  average: "Moyenne sur 30 jours",
  weekValue: (value, number, current) =>
    inProgress(current, `${value} · ${days(number)}`),
  resting: {
    latest: "Dernière valeur",
    on: (day) => `Le ${day}`,
    info: "Fréquence cardiaque au repos",
    infoText:
      "La fréquence cardiaque au repos de chaque jour selon Garmin. Une valeur plus basse que d’habitude est montrée comme meilleure.",
    noLatest: "Aucune fréquence au repos enregistrée",
    noValue: "Pas de fréquence au repos",
    days: "90 jours",
    lineInfo: "90 jours",
    lineText:
      "Chaque point est un jour. La ligne en pointillé est la moyenne des 7 jours qui finissent ce jour-là.",
    lineSummary: (number, average) =>
      `${days(number)} enregistrés, ${average} en moyenne.`,
    noLine: "Aucune fréquence au repos sur ces 90 jours",
    dayValue: (value, average) =>
      average === null ? value : `${value} · moyenne sur 7 jours ${average}`,
    lowest: "La plus basse, 90 jours",
    trend: "Tendance",
    trendNote: "par rapport aux 30 premiers des 90 jours",
    trendInfo: "Tendance",
    trendText:
      "La moyenne sur 30 jours face à la moyenne des 30 premiers des 90 derniers jours. Plus bas est montré comme meilleur.",
    noTrend: "Pas encore assez de jours",
    matrixKey: {
      label: "Fréquence au repos d’un jour",
      atMost: (value) => `${value} ou moins`,
      between: (low, high) => `De ${low} à ${high}`,
      above: (value) => `Plus de ${value}`,
    },
    matrixText:
      "Les niveaux sont les quarts de vos propres valeurs sur les 90 derniers jours ; plus bas est plus vif.",
    weekly: "Moyenne par semaine, 8 semaines",
    weeklyInfo: "Moyenne par semaine",
    weeklyText:
      "La fréquence au repos moyenne de chaque semaine du lundi au dimanche. La semaine en cours est la plus vive.",
    weeklySummary: (number) => `${weeks(number)} avec une fréquence au repos.`,
    noWeekly: "Aucune fréquence au repos sur ces semaines",
  },
  stress: {
    yesterday: "Hier",
    ofHundred: "sur 100",
    info: "Niveaux de stress",
    infoText:
      "Le stress moyen du jour selon Garmin, de 0 à 100, en quatre niveaux : Repos de 0 à 25, Faible de 26 à 50, Moyen de 51 à 75, Élevé de 76 à 100. Aujourd’hui est laissé de côté jusqu’à la fin de la journée.",
    levels: {
      rest: "Repos",
      low: "Faible",
      medium: "Moyen",
      high: "Élevé",
    },
    levelReading: (level, from, to) =>
      `Niveau ${level.toLowerCase()}, de ${String(from)} à ${String(to)}`,
    below: "sous",
    above: "au-dessus de",
    at: "à",
    yourAverage: "votre moyenne sur 30 jours",
    noYesterday: "Aucun stress enregistré hier",
    leftOutToday: "Compté une fois la journée finie",
    noValue: "Aucun stress enregistré",
    perWeek: "Jours par niveau, 12 semaines",
    perWeekInfo: "Jours par niveau",
    perWeekText:
      "Chaque colonne est une semaine du lundi au dimanche, partagée entre les jours de chaque niveau, Repos le plus vif. La semaine en cours compte les jours jusqu’à hier et reste entourée tant qu’elle n’est pas finie.",
    perWeekSummary: (number) =>
      `${days(number)} avec du stress sur ces 12 semaines.`,
    stackValue: (counts) => counts,
    levelCount: (level, number) => `${level} ${String(number)}`,
    noWeeks: "Aucun stress sur ces semaines",
    calm: "Jours calmes",
    calmNote: "niveau Repos",
    ofDays: (number) => `sur ${String(number)}`,
    highest: "Jour le plus élevé",
    noFigure: "Aucun stress sur ces 30 jours",
    matrixKey: {
      label: "Stress d’un jour",
      atMost: (value) => `${String(value)} ou moins`,
      between: (low, high) => `De ${String(low)} à ${String(high)}`,
      above: (value) => `Plus de ${String(value)}`,
    },
    dayValue: (value, level) => `${String(value)} · ${level}`,
    weekdays: "Semaine et week-end",
    weekdaysInfo: "Semaine et week-end",
    weekdaysText:
      "Le stress moyen du lundi au vendredi et le samedi et le dimanche, sur les 12 semaines avant aujourd’hui. Le plus calme est le plus vif.",
    weekdaysLabel: "En semaine",
    weekendsLabel: "Le week-end",
    weekdaysSummary: (weekdays, weekends) =>
      `En moyenne ${weekdays} en semaine et ${weekends} le week-end.`,
    daysNote: (number) => days(number),
    noWeekdays: "Aucun stress sur ces 12 semaines",
  },
  bodyBattery: {
    todayHigh: "Maximum du jour",
    info: "Body Battery",
    infoText:
      "La Body Battery de Garmin, de 0 à 100 : la plus haute et la plus basse de chaque jour.",
    charge: (high) => `Maximum du jour, ${String(high)} sur 100`,
    yesterday: (high, low) => `Hier de ${String(high)} jusqu’à ${String(low)}`,
    noYesterday: "Pas de Body Battery hier",
    noToday: "Pas de Body Battery aujourd’hui",
    noValue: "Pas de Body Battery enregistrée",
    ranges: "Minimum et maximum, 30 jours",
    rangesInfo: "Minimum et maximum",
    rangesText:
      "Chaque barre va de la Body Battery la plus basse à la plus haute d’un jour. Les jours avec un maximum de 90 ou plus sont les plus vifs.",
    rangesSummary: (number, low, high) =>
      `${days(number)} enregistrés, de ${low} à ${high} un jour moyen.`,
    noRanges: "Pas de Body Battery sur ces 30 jours",
    rangeValue: (low, high) => `Min ${String(low)} · max ${String(high)}`,
    averageHigh: "Maximum moyen, 30 jours",
    averageLow: "Minimum moyen, 30 jours",
    full: "Pleine charge",
    fullUnit: (number) => (number <= 1 ? "jour" : "jours"),
    fullNote: "maximum de 90 ou plus",
    matrixKey: {
      label: "Body Battery la plus haute d’un jour",
      below: (value) => `Moins de ${String(value)}`,
      between: (low, high) => `De ${String(low)} à ${String(high)}`,
      atLeast: (value) => `${String(value)} ou plus`,
    },
    highValue: (high, low) =>
      low === null
        ? `Max ${String(high)}`
        : `Max ${String(high)} · min ${String(low)}`,
    afterRun: "Après une course",
    afterRunInfo: "Après une course",
    afterRunText:
      "La Body Battery la plus haute du jour qui suit un jour avec une course, face aux autres jours, sur les 90 derniers jours. Elle décrit vos jours ; elle ne dit pas que la course en est la cause.",
    afterRunLabel: "Matin après une course",
    otherLabel: "Autres matins",
    mornings: (number) => mornings(number),
    afterRunSummary: (after, other) =>
      `En moyenne un maximum de ${after} après une course et de ${other} les autres matins.`,
    notEnough: "Pas encore assez de matins",
  },
};
