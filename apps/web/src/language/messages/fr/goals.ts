import { toolsOf } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

export const goals: Messages["goals"] = {
  title: "Objectifs",
  closePanel: "Fermer le panneau des objectifs",
  suggested: (value) => `Suggestion : ${value}`,
  alcohol: "Alcool",
  running: "Course à pied",
  gym: "Gym",
  sleep: "Sommeil",
  learning: "Apprentissage",
  social: "Vie sociale",
  weightPlan: "Plan de poids",
  weeklyWeightChange: "Évolution du poids par semaine",
  drinkMax: "Maximum de verres par semaine",
  alcoholFreeDays: "Jours sans alcool par semaine",
  oneDrink: "Un verre est une boisson alcoolisée, quelle que soit sa taille.",
  runningDistance: "Distance de course par semaine",
  runningHint: "Pris en compte dès que Garmin envoie des données",
  gymSessions: "Séances de gym par semaine",
  nightlySleep: "Sommeil par nuit",
  bedtime: "Endormi avant",
  sleepHoursRange: "De 4 à 12 heures, par quarts d’heure",
  aNight: (duration) => `${duration} par nuit`,
  asleepBy: (time) => `endormi avant ${time}`,
  englishEpisodes: "Épisodes en anglais par semaine",
  englishTime: "Temps d’anglais par semaine",
  englishHint: "Séries et vidéos réunies",
  englishSuggested: (value) =>
    `Séries et vidéos réunies. Suggestion : ${value}`,
  pagesRead: "Pages lues par semaine",
  newMeanings: "Nouveaux mots et sens par semaine",
  outings: "Sorties par semaine",
  startDate: "Date de départ",
  startWeight: "Poids de départ",
  targetWeight: "Poids visé",
  targetDate: "Date visée",
  planNote:
    "Ces quatre valeurs tracent le couloir entre un rythme rapide et un rythme lent.",
  weightChangeTarget: "Évolution visée par semaine",
  kilogramsPerWeek: "kg/semaine",
  weightChangeHint: "Négatif pour perdre du poids",
  targetDateTooEarly: "Doit suivre la date de départ",
  noMax: "Aucun maximum",
  max: (drinks) => `${drinks} max`,
  alcoholFree: (days) =>
    count(days, { one: "jour sans alcool", several: "jours sans alcool" }),
  perWeek: (amount) => `${amount} par semaine`,
  target: (weight) => `Objectif ${weight}`,
  by: (path, month) => `${path} d’ici ${month}`,
};
