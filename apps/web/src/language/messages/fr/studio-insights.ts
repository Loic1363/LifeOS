import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count, figure } = toolsOf("fr");

const DAY: Noun = { one: "jour", several: "jours" };

const days = (number: number): string => count(number, DAY);

const withClearness = (text: string, clear: boolean): string =>
  clear ? text : `${text}, pas net`;

export const studioInsights: Messages["studioInsights"] = {
  tabList: "Parties d’Insights",
  tabs: {
    overview: "Vue d’ensemble",
    drivers: "Facteurs",
    aftermath: "Après-coup",
    progress: "Progrès",
    myCharts: "Mes graphiques",
  },
  shortTabs: {
    overview: "Ensemble",
    drivers: "Facteurs",
    aftermath: "Après",
    progress: "Progrès",
    myCharts: "Graphes",
  },
  period: {
    sinceStart: "Depuis le début",
    sinceStartShort: "Tout",
    since: (day, number) => `Depuis le ${day} · ${days(number)}`,
    between: (dates, number) => `${dates} · ${days(number)}`,
  },
  tabUnits: {
    links: (number) => (number === 1 ? "lien trouvé" : "liens trouvés"),
    after: (habit) => `après ${habit}`,
    toRecover: "pour récupérer",
    better: "en mieux",
    charts: (number) => (number === 1 ? "graphique" : "graphiques"),
    moreDays: (number) =>
      number === 1 ? "encore 1 jour" : `encore ${String(number)} jours`,
    notEnough: "pas encore assez de jours",
  },
  values: {
    days,
    atLeastDays: (number) => `${String(number)}+ jours`,
    noClearEffect: "Aucun effet net",
    ofTotal: (part, total) => `${String(part)} sur ${String(total)}`,
    rise: (text) => `+${text}`,
    fall: (text) => `−${text}`,
  },
  shortHabits: {
    anyAlcoholicDrink: "un verre",
    severalAlcoholicDrinks: "3+ verres",
    severalCoffees: "2+ cafés",
    manySteps: `${figure(10_000)}+ pas`,
    run: "une course",
    gymSession: "une séance de gym",
    outing: "une sortie",
    englishTime: "l’anglais",
    pagesRead: "la lecture",
    shortNight: "une nuit courte",
  },
  timings: {
    sameDay: "le même jour",
    followingDay: "le jour suivant",
    nextDay: "le lendemain",
    nextNight: "la nuit suivante",
    oneDayLater: "un jour plus tard",
  },
  directions: { together: "ensemble", opposite: "en sens inverse" },
  overview: {
    matrix: "Ce qui va ensemble",
    matrixLine:
      "Chaque paire n’apparaît qu’une fois : lisez une ligne contre une colonne.",
    larger: "plus grand = plus fort",
    pairName: (first, second, direction, timing, strength, number) =>
      `${first} et ${second}, ${direction}, ${timing}, ${strength.toLowerCase()}, ${days(number)}`,
    and: "et",
    pair: "Paire choisie",
    together: (timing) => `Ils montent et descendent ensemble, ${timing}.`,
    opposite: (timing) => `Quand l’un monte, l’autre descend, ${timing}.`,
    strength: "Force",
    timing: "Moment",
    basedOn: "Calculé sur",
    neverCause:
      "Un lien dit que deux mesures varient ensemble. Ce n’est jamais une cause.",
    showInChart: "Afficher dans le graphique",
    scatter: (first, second, timing, number) =>
      `${days(number)} de ${first} face à ${second}, ${timing}`,
    laterAxis: (series, timing) => `${series}, ${timing}`,
    firstFour: (selected) =>
      `Moyennes par jour de la semaine des 4 premières des ${String(selected)} mesures affichées.`,
  },
  drivers: {
    modes: "Mode des facteurs",
    habits: "Habitudes",
    bestDays: "Meilleurs jours",
    question: "Ce qui va avec un meilleur ou un moins bon",
    without: "sans",
    with: "avec",
    uncertain: "Incertain",
    uncertainDifference: (difference) => `${difference}, incertain`,
    row: (habit, withValue, withoutValue, difference) =>
      `${habit} : ${withValue} avec, ${withoutValue} sans, ${difference}`,
    bestRow: (series, best, worst, difference) =>
      `${series} : ${best} les meilleurs jours, ${worst} les moins bons, ${difference}`,
    best: "meilleurs jours",
    worst: "moins bons jours",
  },
  aftermath: {
    after: "Après",
    days: ["Jour", "+1", "+2", "+3"],
    clearUntil: (moment) => `Dernier moment net : ${moment}`,
    clearNowhere: "Jamais net",
    bar: (moment, difference, clear) =>
      withClearness(`${moment} : ${difference}`, clear),
  },
  progress: {
    headline: (total, windowDays) =>
      `mesures sur ${String(total)} vont mieux que pendant vos ${String(windowDays)} premiers jours`,
    better: "Mieux",
    notBetter: "Pas mieux",
    tooFew: "Trop peu de jours",
    curve: (series, first, last, verdict) =>
      `${series} : ${first} au début, ${last} maintenant, ${verdict.toLowerCase()}`,
  },
  myCharts: {
    newChartHint: "un titre, un type, une à quatre mesures",
  },
};
