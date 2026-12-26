import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count, figure } = toolsOf("fr");

const ROUTINE: Noun = { one: "routine", several: "routines" };
const DAY: Noun = { one: "jour", several: "jours" };
const LEFT: Noun = { one: "routine restante", several: "routines restantes" };
const POINT: Noun = { one: "point", several: "points" };
const DONE: Noun = { one: "routine faite", several: "routines faites" };

const routines = (number: number): string => count(number, ROUTINE);

export const studioToday: Messages["studioToday"] = {
  regions: {
    greeting: "Salutation",
    score: "Score d’évolution",
    figures: "Chiffres clés et objectifs de la semaine",
  },
  greeting: {
    morning: (name) => `Bonjour, ${name}`,
    afternoon: (name) => `Bon après-midi, ${name}`,
    evening: (name) => `Bonsoir, ${name}`,
    night: (name) => `Bonne nuit, ${name}`,
    withoutName: {
      morning: "Bonjour",
      afternoon: "Bon après-midi",
      evening: "Bonsoir",
      night: "Bonne nuit",
    },
    fallback: "Voici votre journée.",
    otherDayFallback: "Voici cette journée.",
    clauses: {
      sleep: (duration) => `${duration} de sommeil`,
      sleepWithScore: (duration, score) =>
        `${duration} de sommeil (score ${score})`,
      routinesToday: (number, first) =>
        number === 1
          ? `1 routine aujourd’hui : ${first}`
          : `${routines(number)} aujourd’hui, à commencer par ${first}`,
      withoutDrink: (days) => `${count(days, DAY)} sans alcool`,
      routinesLeft: (number) => count(number, LEFT),
      scoreUp: (points, days) =>
        `un score en hausse de ${count(points, POINT)} en ${figure(days)} jours`,
      scoreDown: (points, days) =>
        `un score en baisse de ${count(points, POINT)} en ${figure(days)} jours`,
      scoreUnchanged: (days) => `un score stable sur ${figure(days)} jours`,
      routinesBeforeBed: (number) =>
        `${routines(number)} à faire avant de dormir`,
      stepsSoFar: (steps) => `${steps} pas aujourd’hui pour l’instant`,
      bedtime: (time) => `votre objectif de coucher est ${time}`,
      stillOpen: (name) => `${name} reste à faire`,
      routinesDone: (done, number) =>
        `${count(done, DONE)} sur ${figure(number)}`,
      steps: (steps) => `${steps} pas`,
    },
  },
  score: {
    centre: (level, change, days) =>
      `Niveau ${level} · ${change} en ${figure(days)} jours`,
    centreWithoutChange: (level) => `Niveau ${level}`,
    outOf: (maximum) => `sur ${maximum}`,
    points: (points, maximum) => `${points} / ${maximum}`,
    rowSummary: (pillar, points, maximum, share, change, days) =>
      `${pillar} : ${points} points sur ${maximum}, ${share}, ${change} en ${figure(days)} jours`,
    ringsSummary: (score, maximum, rows) =>
      `Score d’évolution ${score} sur ${maximum}. ${rows.join(". ")}.`,
  },
  road: {
    onTheRoad: "sur la route",
    driving: "de conduite",
    stops: "arrêts",
    oneStop: "arrêt",
    week: "Semaine",
    month: "Mois",
    year: "Année",
    home: "Domicile",
  },
  list: {
    heading: "Reste à faire aujourd’hui",
  },
  strip: {
    weight: "Poids",
    sleepScore: "Score de sommeil",
    steps: "Pas",
    restingHeartRate: "FC au repos",
    alcoholFree: "Sans alcool",
    targets: {
      gym: "Salle",
      englishEpisodes: "Anglais",
      reading: "Lecture",
      alcoholFreeDays: "Jours sans alcool",
      running: "Course",
    },
    recent: (label) => `${label}, valeurs récentes`,
  },
};
