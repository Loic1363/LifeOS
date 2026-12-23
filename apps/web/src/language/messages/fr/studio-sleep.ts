import type { Messages } from "../en";

export const studioSleep: Messages["studioSleep"] = {
  title: "Sommeil",
  loadFailed: "Les données de sommeil n’ont pas pu être chargées",
  noData:
    "Pas encore de données Garmin. Synchronisez Garmin pour les importer.",
  nightOf: (from, to) => `Nuit du ${from} au ${to}`,
  goToNight: "Aller à une nuit",
  chooseNight: "Nuit à afficher",
  stages: {
    legend: "Phases de sommeil",
    deep: "Profond",
    rem: "Paradoxal",
    light: "Léger",
    awake: "Éveil",
    inText: {
      deep: "profond",
      rem: "paradoxal",
      light: "léger",
      awake: "éveil",
    },
  },
  nights: {
    title: "Nuit par nuit",
    night: "Nuit",
    score: "Score",
    highestScore: "sur 100",
    asleep: "Sommeil",
    lastNight: "Dernière nuit",
    noScore: "Aucun score",
    notRecorded: "Aucun sommeil enregistré",
    noTimes: "Heures non enregistrées",
    times: (start, end) => `${start} à ${end}`,
    scoreOf: (score) => `score ${String(score)}`,
    stagesNote: "Minutes par phase : leur ordre n’est pas enregistré.",
    summary: (period, average, over) =>
      `${period} : en moyenne ${average} de sommeil par nuit ${over}, entre sommeil profond, paradoxal, léger et éveil.`,
    noDuration: (period) => `${period} : aucune durée de sommeil.`,
  },
  period: (nights, from, to) => `${String(nights)} nuits du ${from} au ${to}`,
};
