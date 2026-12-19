import { toolsOf } from "../../language-tools";
import type { Messages } from "../en";

const { count, figure, isOne } = toolsOf("fr");

const DAY = { one: "jour", several: "jours" };
const TRY_AGAIN = "Réessayez.";

type NeededDays = Parameters<
  Messages["statistics"]["readings"]["needs"]
>[0][number];

const NEEDED_PLACES: Readonly<Record<NeededDays["place"], string>> = {
  inAll: "",
  withIt: " avec",
  withoutIt: " sans",
  amongBest: " parmi les meilleurs",
  amongWorst: " parmi les moins bons",
  inBaseline: " de référence",
  inFirstDays: " dans les 14 premiers",
  inLastDays: " dans les 14 derniers",
};

function daysText(days: number): string {
  return count(days, DAY);
}

function withCapital(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function notEnough(days: number): string {
  return `${daysText(days)} ne ${isOne(days) ? "suffit" : "suffisent"} pas`;
}

export const statistics: Messages["statistics"] = {
  title: "Insights",
  section: "Statistiques",
  loadFailed: "Les insights n’ont pas pu être chargés",
  tabs: {
    overview: "Vue d’ensemble",
    allSeries: "Toutes les mesures",
    myCharts: "Mes graphiques",
    drivers: "Habitudes",
    bestDays: "Meilleurs jours",
    aftermath: "Lendemains",
    progress: "Progression",
  },
  series: {
    weight: "Poids",
    sleepScore: "Score de sommeil",
    sleepDuration: "Durée de sommeil",
    deepSleep: "Sommeil profond",
    lightSleep: "Sommeil léger",
    remSleep: "Sommeil paradoxal",
    awakeTime: "Temps éveillé",
    steps: "Pas",
    runningDistance: "Course à pied",
    restingHeartRate: "Fréquence cardiaque au repos",
    stress: "Stress",
    bodyBattery: "Body Battery",
    alcoholicDrinks: "Verres d’alcool",
    coffee: "Café",
    water: "Eau",
    outings: "Sorties",
    mood: "Humeur",
    energy: "Énergie",
    gymSets: "Séries de gym",
    englishTime: "Temps d’anglais",
    pagesRead: "Pages lues",
    newWords: "Nouveaux mots",
  },
  moodAndEnergy: "Humeur et énergie",
  days: daysText,
  noValue: "aucune valeur",
  period: {
    label: "Période",
    sinceUnknownStart: "Depuis le début",
    optionSince: (day) => `Depuis le ${day}`,
    since: (day) => `depuis le ${day}`,
    overLastDays: (days) =>
      isOne(days)
        ? "sur le dernier jour"
        : `sur les ${figure(days)} derniers jours`,
    short: (days) => `${figure(days)} j`,
    dates: (first, last) => `Du ${first} au ${last}`,
    withDays: (dates, days) => `${dates}, ${daysText(days)}`,
    withDaysOf: (dates, days, asked) =>
      `${dates}, ${figure(days)} jours sur ${figure(asked)}`,
    startsAtStart: "La période commence à votre date de début.",
  },
  overview: {
    chart: "Mesures ensemble",
    chartNote:
      "Chaque ligne va de sa valeur la plus basse à sa valeur la plus haute.",
    emptyChart: "Aucune valeur pour ces mesures sur cette période",
    smoothed: "Moyenne sur 7 jours",
    weekdays: "Moyennes par jour de la semaine",
    links: "Liens les plus forts",
    today: "Aujourd’hui",
    thisWeek: "Cette semaine",
    nothingToday: "Rien de fiable à dire aujourd’hui.",
    nothingThisWeek: "Rien de fiable à dire cette semaine.",
    linksNeed: (period, days) =>
      `Pour trouver des liens ${period}, il faut encore ${daysText(days)}.`,
    strengths: { light: "Léger", clear: "Net", strong: "Fort" },
    showMore: (hidden) => `Afficher ${figure(hidden)} de plus`,
    showFewer: "Afficher moins",
    showSince: (day) => `Afficher depuis le ${day}`,
    linkMinimum: (days) =>
      `Un lien demande ${daysText(days)} avec les deux valeurs.`,
    noSharedDay: (days) =>
      `Deux mesures n’ont encore aucun jour en commun : il faut encore ${daysText(days)}.`,
    closestPair: (shared, days) =>
      `La paire la plus proche en compte ${figure(shared)} : il faut encore ${daysText(days)}.`,
    noLink: (period) =>
      `${withCapital(period)}, aucun lien fiable. Un lien n’est affiché que si le hasard l’explique mal.`,
    tooFewForLinks: (days) => `${notEnough(days)} pour trouver des liens.`,
    tooFewForMostLinks: (days) =>
      `${notEnough(days)} pour la plupart des liens.`,
    noData: (period) =>
      `${withCapital(period)}, aucune valeur par jour. Notez une journée ou synchronisez Garmin, et les mesures apparaîtront ici.`,
    summary: (dates, series) => `${dates} : ${series.join(" ; ")}.`,
    seriesOfChart: "Mesures du graphique",
    seriesPicker: "Mesure",
    chartPicker: "Graphique",
    addSeries: "Ajouter une mesure",
    remove: (series) => `Retirer ${series}`,
  },
  board: {
    title: "Toutes les mesures ensemble",
    presets: "Sélections",
    presetNames: {
      main: "Principales",
      sleep: "Sommeil",
      body: "Corps",
      habits: "Habitudes",
      learning: "Apprentissage",
      all: "Toutes",
      none: "Aucune",
    },
    rows: "Mesure par mesure",
    noSeriesSelected:
      "Aucune mesure n’est affichée. Choisissez une sélection ou une mesure.",
    noValueSelected:
      "Aucune valeur sur cette période pour les mesures affichées.",
    noValueInPeriod: "Aucune valeur sur cette période",
    dailyNote: "Valeurs par jour : un jour sans valeur laisse un vide.",
    averagedNote:
      "Moyennes sur 7 jours : avec moins de 4 valeurs en 7 jours, la ligne laisse un vide.",
    ownScaleNote:
      "Chaque ligne va de sa valeur la plus basse à sa valeur la plus haute.",
    fewDays: (days) =>
      `Seulement ${daysText(days)} depuis votre date de début : les lignes s’allongent à chaque journée notée.`,
  },
  myCharts: {
    title: "Mes graphiques",
    line: "Chaque graphique garde sa propre période.",
    newChart: "Nouveau graphique",
    editChart: "Modifier le graphique",
    none: "Aucun graphique",
    invitation:
      "Choisissez vos mesures une fois et retrouvez le graphique ici à chaque visite. Commencez par l’un de ceux-ci, ou créez le vôtre.",
    readyMade: "Graphiques prêts à l’emploi",
    readyMadeCharts: {
      sleep: {
        title: "Sommeil",
        description:
          "Une barre par nuit avec le sommeil profond, léger et paradoxal et le temps éveillé, sur 30 jours.",
      },
      weight: {
        title: "Poids",
        description: "Une ligne depuis votre date de début.",
      },
    },
    add: "Ajouter",
    addChart: (title) => `Ajouter ${title}`,
    added: (title) => `${title} : graphique ajouté.`,
    deleted: (title) => `${title} : graphique supprimé.`,
    addFailed: (title) => `« ${title} » n’a pas été ajouté. ${TRY_AGAIN}`,
    moveFailed: (title) => `« ${title} » n’a pas été déplacé. ${TRY_AGAIN}`,
    deleteFailed: (title) => `« ${title} » n’a pas été supprimé. ${TRY_AGAIN}`,
    saveFailed: `Le graphique n’a pas été enregistré. ${TRY_AGAIN}`,
    place: (title, position, total) =>
      `${title}, graphique ${figure(position)} sur ${figure(total)}.`,
    actionsOf: (title) => `Actions de ${title}`,
    moveUp: (title) => `Monter ${title}`,
    moveDown: (title) => `Descendre ${title}`,
    edit: (title) => `Modifier ${title}`,
    delete: (title) => `Supprimer ${title}`,
    deleteQuestion: (title) => `Supprimer « ${title} » ?`,
    confirmDelete: "Supprimer",
    seriesOf: (title) => `Mesures de ${title}`,
    averagedNote: "Moyennes sur 7 jours : un vide indique moins de 4 valeurs.",
    ownScaleNote: "Chaque ligne a sa propre échelle.",
    dailyLegend: "La légende donne les valeurs par jour.",
    barNotes: {
      day: "Une barre par jour : un jour sans valeur n’a pas de barre.",
      week: "Une barre par semaine : la moyenne par jour.",
      month: "Une barre par mois : la moyenne par jour.",
    },
    leftOut: (nights) =>
      isOne(nights)
        ? `${figure(nights)} nuit avec une valeur manquante n’est pas affichée.`
        : `${figure(nights)} nuits avec une valeur manquante ne sont pas affichées.`,
    noCompleteNight: "Aucune nuit avec toutes les valeurs sur cette période",
    total: "Total",
    totalWithTimeAwake: "Total, temps éveillé compris",
  },
  editor: {
    chartTitle: "Titre",
    type: "Type",
    series: "Mesures",
    types: {
      lines: "Lignes",
      area: "Aire",
      bars: "Barres",
      stackedBars: "Barres empilées",
    },
    hints: {
      lines:
        "Jusqu’à 4 mesures de toute sorte. Des unités différentes ont chacune leur échelle.",
      area: "1 ou 2 mesures de la même unité, remplies depuis zéro.",
      bars: "Jusqu’à 4 mesures de la même unité, côte à côte, depuis zéro.",
      stackedBars:
        "2 à 4 parties d’un même tout : les phases de sommeil, ou le sommeil et le temps éveillé.",
    },
    farFromZero: "Jamais proche de zéro : choisissez Lignes",
    otherUnit: "Autre unité : choisissez Lignes",
    notAPart: "Ne fait pas partie d’un tout : choisissez Lignes ou Barres",
    countedTwice: "Déjà compté dans Durée de sommeil",
    holdsThePhases: "Contient déjà les phases",
    mostSeries: (most) => `${figure(most)} mesures au plus`,
    fewestSeries: (fewest) =>
      isOne(fewest)
        ? "Choisissez au moins 1 mesure."
        : `Choisissez au moins ${figure(fewest)} mesures.`,
    misfits: (type, series) =>
      `${type} : ce type ne peut pas afficher ${series}. Décochez ou changez le type.`,
    titleMissing: "Donnez un titre au graphique.",
  },
  habits: {
    anyAlcoholicDrink: "Au moins un verre d’alcool",
    severalAlcoholicDrinks: "3 verres d’alcool ou plus",
    severalCoffees: "2 cafés ou plus",
    manySteps: `${figure(10_000)} pas ou plus`,
    run: "Une course",
    gymSession: "Une séance de gym",
    outing: "Une sortie",
    englishTime: "Temps d’anglais",
    pagesRead: "Pages lues",
    shortNight: "Une nuit de moins de 6 heures",
  },
  readings: {
    uncertain: "Incertain",
    unchanged: "Inchangé",
    verdicts: { better: "Mieux", worse: "Moins bien", changed: "Changé" },
    difference: "Écart",
    seriesHeading: "Mesure",
    needs: (groups) => {
      const missing = groups.map(
        ({ days, place }, index) =>
          `${index === 0 ? daysText(days) : figure(days)}${NEEDED_PLACES[place]}`,
      );
      return `Il manque ${missing.join(" et ")}`;
    },
    needsValues: (days) => `Il faut ${daysText(days)} avec une valeur`,
    intervalNote:
      "La fourchette sous un écart est son intervalle à 90 %. Quand elle comprend zéro, la ligne indique Incertain. Même ainsi, environ une ligne sur dix peut paraître nette par hasard.",
    adjustedIntervalNote:
      "La fourchette sous un écart est son intervalle à 95 %. Une ligne indique Incertain quand sa fourchette comprend zéro, ou quand le hasard seul pourrait la donner parmi toutes les lignes affichées ensemble.",
    adjustedDifferenceNote:
      "Les écarts laissent de côté la tendance lente et le rythme de la semaine de chaque mesure ; les moyennes les gardent.",
  },
  drivers: {
    question:
      "Ce qui va de pair avec un meilleur ou un moins bon résultat pour",
    title: "Habitudes comparées",
    measure: "Mesure",
    habit: "Habitude",
    after: "Après",
    without: "Sans",
    skipped: (measure, habits) =>
      `Pas de comparaison, car mesuré en même temps que « ${measure} » : ${habits.join(", ")}.`,
    note: (days) =>
      `Une habitude est comparée avec la nuit et le jour qui la suivent, à partir de ${daysText(days)} de chaque côté.`,
  },
  bestDays: {
    question: "Ce qui change lors de mes meilleurs jours pour",
    title: "Meilleurs jours face aux moins bons jours",
    goodDay: "Bon jour",
    best: "Meilleurs jours",
    worst: "Moins bons jours",
    atLeast: (measure, limit) => `${measure.toLowerCase()} à ${limit} ou plus`,
    atMost: (measure, limit) => `${measure.toLowerCase()} à ${limit} ou moins`,
    heading: (group, limit) => `${group}, ${limit}`,
    counts: (best, bestDays, worst, worstDays) =>
      `Meilleurs jours : ${best}, ${daysText(bestDays)}. Moins bons jours : ${worst}, ${daysText(worstDays)}.`,
    together: "Mesuré en même temps que le score de sommeil",
    note: "Les meilleurs et les moins bons jours sont le quart du haut et le quart du bas, autant que le permettent les jours de même valeur. Les habitudes sont celles de la veille.",
  },
  aftermath: {
    question: "À quoi ressemblent les jours après",
    title: "Jour par jour après le déclencheur",
    trigger: "Déclencheur",
    outcome: "Mesure",
    grid: "Grille",
    addOutcome: "Ajouter une mesure",
    dayColumns: ["Jour même", "Lendemain", "Surlendemain", "Troisième jour"],
    baseline: (average, days) => `Référence ${average}, ${daysText(days)}`,
    triggerDays: (days) => `Déclencheur présent sur ${daysText(days)}.`,
    measuredTogether: (habit) =>
      `Pas de comparaison : mesuré en même temps que « ${habit} ».`,
    note: "Chaque écart se lit par rapport aux jours de référence : sans déclencheur ce jour-là ni les trois jours précédents. Les jours se comptent depuis le dernier déclencheur. La couleur s’atténue quand l’écart est petit.",
  },
  progress: {
    question: "Ce qui a changé depuis le début",
    title: "Premiers jours face aux derniers jours",
    change: "Changement",
    first: "14 premiers jours",
    last: "14 derniers jours",
    note: (windowDays, values) =>
      `Les ${figure(windowDays)} premiers jours face aux ${figure(windowDays)} derniers, à partir de ${figure(values)} valeurs de chaque côté.`,
  },
};
