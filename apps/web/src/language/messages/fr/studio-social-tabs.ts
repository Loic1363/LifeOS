import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const OUTING: Noun = { one: "sortie", several: "sorties" };
const WEEK: Noun = { one: "semaine", several: "semaines" };
const DAY: Noun = { one: "jour", several: "jours" };
const NIGHT: Noun = { one: "nuit", several: "nuits" };
const PERSON: Noun = { one: "personne", several: "personnes" };

const outings = (number: number): string => count(number, OUTING);
const weeks = (number: number): string => count(number, WEEK);
const days = (number: number): string => count(number, DAY);
const nights = (number: number): string => count(number, NIGHT);
const people = (number: number): string => count(number, PERSON);

const withLeftOut = (text: string, number: number): string =>
  number === 0
    ? text
    : number === 1
      ? `${text} Une sortie sans heure de fin est laissée de côté.`
      : `${text} ${String(number)} sorties sans heure de fin sont laissées de côté.`;

const withMarks = (text: string, marks: readonly string[]): string =>
  [text, ...marks].join(" · ");

export const studioSocialTabs: Messages["studioSocialTabs"] = {
  title: "Vie sociale",
  tabList: "Parties de la vie sociale",
  loadFailed: "Impossible de charger la vie sociale",
  logOuting: "Noter une sortie",
  tabs: {
    outings: "Sorties",
    people: "Personnes",
    evenings: "Soirées",
    score: "Score",
  },
  tabUnits: {
    ofGoal: (goal) => `sur ${String(goal)} cette semaine`,
    seen: "vues · 30 j",
    home: "retour moy. · 30 j",
    ofMaximum: (maximum) => `sur ${String(maximum)}`,
  },
  person: {
    seen: (name, number, lastSeen) =>
      `${name} · ${outings(number)} · vu le ${lastSeen}`,
    others: (number) => `${String(number)} de plus`,
    othersNamed: (names) => `Aussi vus : ${names}`,
  },
  outings: {
    thisWeek: "Cette semaine",
    ofGoal: (goal) => `sur ${String(goal)}`,
    segments: (number, goal) =>
      `${outings(number)} cette semaine, objectif ${String(goal)}`,
    run: (number) =>
      number === 0
        ? "Pas encore de semaine à l’objectif d’affilée"
        : `${weeks(number)} d’affilée à l’objectif`,
    runInfo: "Semaines d’affilée",
    runText:
      "Semaines du lundi au dimanche qui ont atteint l’objectif, l’une après l’autre. La semaine en cours compte dès qu’elle atteint l’objectif.",
    everyDay: "Chaque jour",
    everyDaySince: (day) => `Chaque jour depuis le ${day}`,
    matrixInfo: "Niveaux des jours",
    matrixKey: {
      label: "Sorties d’un jour",
      none: "Aucune sortie",
      one: "Une sortie",
      more: "Deux ou plus, avec leur nombre",
    },
    noOuting: "Aucune sortie",
    dayOutings: (number) => outings(number),
    matrixSummary: (number, from, to, total) =>
      `${days(number)} du ${from} au ${to}, ${outings(total)}`,
    thisMonth: "Ce mois-ci",
    outingsUnit: (number) => (number <= 1 ? "sortie" : "sorties"),
    versusMonth: (difference, month, number) =>
      `${difference} par rapport aux ${days(number)} premiers jours de ${month}`,
    notCounted: (month) => `${month} pas entièrement noté`,
    perWeek: (number) => `Par semaine · ${weeks(number)}`,
    average: "moy.",
    noAverage: "Pas encore de semaine complète",
    busiest: "Jour le plus fréquent · 12 semaines",
    busiestShare: (share) => `${share} des sorties`,
    noBusiest: "Aucune sortie en 12 semaines",
    perWeekTitle: "Sorties par semaine",
    perWeekSummary: (number, total) => `${weeks(number)}, ${outings(total)}`,
    perWeekInfo: "À propos des semaines",
    perWeekText: (goal) =>
      `La ligne pointillée est l’objectif de ${outings(goal)} par semaine. Les semaines à l’objectif sont les plus vives, une semaine vide est un contour et la semaine en cours a un anneau pointillé.`,
    week: (label) => label,
    weekValue: (number, goal, current) =>
      withMarks(outings(number), [
        ...(number >= goal ? ["objectif atteint"] : []),
        ...(current ? ["en cours"] : []),
      ]),
    latest: "Dernières sorties",
    noLatest: "Aucune sortie pour l’instant",
    withNobody: "Personne de nommé",
  },
  people: {
    seenTitle: "Vues en 30 jours",
    peopleUnit: (number) => (number <= 1 ? "personne" : "personnes"),
    newPeople: (number) =>
      number === 0
        ? "Personne de vu pour la première fois"
        : `${people(number)} vues pour la première fois`,
    noPeople: "Personne de nommé en 30 jours",
    bubblesTitle: "Qui vous voyez le plus · 30 jours",
    bubblesSummary: (number) => `${people(number)}, la plus vue d’abord`,
    bubblesInfo: "À propos des cercles",
    bubblesText:
      "Un cercle par personne, sa surface en proportion des sorties des 30 derniers jours.",
    mostSeenTitle: "Les plus vues · 30 jours",
    quietTitle: "Pas vues depuis un moment",
    quietInfo: "Qui figure ici",
    quietText:
      "Les personnes vues lors d’au moins deux sorties, mais pas ces 14 derniers jours, la plus vue d’abord. Au-delà de 30 jours, la barre prend la couleur d’avertissement.",
    daysAgo: (number) => `il y a ${days(number)}`,
    quietSeen: (name, number, lastSeen) =>
      `${name} · ${outings(number)} en tout · vu le ${lastSeen}`,
    noQuiet: "Tout le monde a été vu récemment",
    mostSeen: "La plus vue · 30 jours",
    mostSeenNote: (number) => `${outings(number)} en 30 jours`,
    group: "Groupe moyen · 30 jours",
    groupUnit: "personnes",
    noGroup: "Aucune sortie en 30 jours",
  },
  evenings: {
    homeTitle: "Heure de retour moyenne · 30 jours",
    homeInfo: "À propos de la moyenne",
    homeText: (number) =>
      withLeftOut(
        "La moyenne des heures de fin des 30 derniers jours, prise autour de minuit.",
        number,
      ),
    averageOut: (duration) => `Dehors ${duration} en moyenne`,
    latest: (time, day) => `Retour le plus tardif ${time}, ${day}`,
    noHome: "Aucune heure de fin en 30 jours",
    rangesTitle: "Soirée par soirée · 3 semaines",
    rangesInfo: "À propos des soirées",
    rangesText: (number) =>
      withLeftOut(
        "Une ligne par sortie, de son début à sa fin sur un axe de 17:00 à 06:00, la plus récente d’abord. Les soirées finies après 01:00 sont les plus vives.",
        number,
      ),
    rangesSummary: (number) => outings(number),
    range: (from, to) => `${from} → ${to}`,
    noRanges: "Aucune sortie avec horaires en 3 semaines",
    sleepTitle: "Sommeil après une sortie · 90 jours",
    sleepInfo: "À propos des nuits",
    sleepText: (after, other) =>
      `Le score de sommeil moyen de la nuit qui suit un jour avec sortie, à côté des autres nuits qui suivent un jour noté. ${nights(after)} après une sortie, ${nights(other)} sinon. Les jours non notés sont laissés de côté.`,
    afterOuting: "Après une sortie",
    otherNights: "Autres nuits",
    scoreUnit: "score",
    nightsCount: (number) => nights(number),
    sleepDifference: (difference) => `${difference} points après une sortie`,
    sameSleep: "Le même score après une sortie",
    notEnough: "Pas encore assez de nuits",
    weekdaysTitle: "Quand vous sortez · 12 semaines",
    weekdaysSummary: (total) => outings(total),
    weekdayValue: (number) => outings(number),
    longest: "Soirée la plus longue · 90 jours",
    longestInfo: "À propos de la soirée la plus longue",
    longestText: (number) =>
      withLeftOut(
        "La sortie la plus longue des 90 derniers jours, de son début à sa fin.",
        number,
      ),
    noLongest: "Aucune heure de fin en 90 jours",
    drinks: "Verres les jours de sortie · 90 jours",
    drinksUnit: "moy.",
    drinksOther: (value) => `contre ${value} les autres jours`,
    drinksInfo: (outing, other) =>
      `Verres d’alcool des jours notés : ${days(outing)} avec une sortie, ${days(other)} sans.`,
    noDrinks: "Aucun jour noté en 90 jours",
  },
  score: {
    pillarTitle: "Pilier Vie sociale",
    ofMaximum: (maximum) => `sur ${String(maximum)}`,
    meter: (points, maximum) =>
      `${String(points)} points sur ${String(maximum)}`,
    change: (change) => `${change} en 30 jours`,
    perWeekTitle: "Points par semaine",
    perWeekSummary: (number) => weeks(number),
    perWeekInfo: "À propos des points",
    perWeekText:
      "Les points de Vie sociale de chaque semaine, à son dimanche ou aujourd’hui. Les semaines dont les sorties ont atteint l’objectif sont les plus vives ; la semaine en cours a un anneau pointillé.",
    points: (points, reached, current) =>
      withMarks(`${String(points)} points`, [
        ...(reached ? ["objectif atteint"] : []),
        ...(current ? ["en cours"] : []),
      ]),
    noWeeks: "Pas encore de semaine notée",
    weeksAtGoal: "Semaines à l’objectif · 12 dernières",
    weeksOf: (number) => `sur ${String(number)}`,
    share: "Part de votre score",
    shareOf: (total) => `sur ${String(total)} points`,
    noShare: "Pas encore de points",
  },
};
