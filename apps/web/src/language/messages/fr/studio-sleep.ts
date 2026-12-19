import type { Sentence, SentencePart } from "../../sentence";
import type { Messages } from "../en";
import type { NightFacts } from "../en/studio-sleep";

function scorePill(score: number): SentencePart {
  return { pill: `${String(score)} sur 100`, tone: "green" };
}

function nightParts(
  { asleep, start, end, score, bestIn }: NightFacts,
  opening: string,
): Sentence {
  const times: readonly SentencePart[] =
    start === null || end === null
      ? []
      : [
          " de ",
          { pill: start, tone: "neutral" },
          " à ",
          { pill: end, tone: "neutral" },
        ];
  const best =
    bestIn === null ? "." : `, votre meilleure nuit sur ${String(bestIn)}.`;
  if (asleep === null) {
    return score === null
      ? [`${opening}dormi une durée inconnue`, ...times, "."]
      : [`${opening}obtenu un score de `, scorePill(score), best];
  }
  return [
    `${opening}dormi `,
    { pill: asleep, tone: "coral", sign: "night" },
    ...times,
    ...(score === null
      ? [". Cette nuit n’a pas de score."]
      : [" et obtenu ", scorePill(score), best]),
  ];
}

export const studioSleep: Messages["studioSleep"] = {
  title: "Sommeil",
  loadFailed: "Les données de sommeil n’ont pas pu être chargées",
  noData:
    "Pas encore de données Garmin. Synchronisez Garmin pour les importer.",
  views: {
    lastNight: "Dernière nuit",
    allNights: "Toutes les nuits",
    deep: "Profond",
    rem: "Paradoxal",
    light: "Léger",
    awake: "Éveil",
    week: "7 nuits",
    month: "30 nuits",
  },
  sections: {
    stages: "Phases",
    averages: "Moyennes",
  },
  nightOf: (from, to) => `Nuit du ${from} au ${to}`,
  nightsTo: (nights, day) => `${String(nights)} nuits jusqu’au ${day}`,
  goToNight: "Aller à une nuit",
  chooseNight: "Nuit à afficher",
  listNote:
    "Le nombre à côté de chaque nuit est son score de sommeil, sur 100.",
  strip: {
    label: "Choisir une nuit",
    scored: (day, score) => `Nuit jusqu’au ${day} : score ${String(score)}`,
    noScore: (day) => `Nuit jusqu’au ${day} : aucun score`,
    notRecorded: (day) => `Nuit jusqu’au ${day} : non enregistrée`,
  },
  sentences: {
    lastNight: (night) => nightParts(night, "Vous avez "),
    pastNight: (day, night) =>
      nightParts(night, `La nuit jusqu’au ${day}, vous avez `),
    notRecordedYet: (latest) =>
      latest === null
        ? ["La dernière nuit n’est pas encore enregistrée."]
        : [
            "La dernière nuit n’est pas encore enregistrée. La plus récente est celle du ",
            { pill: latest, tone: "neutral", sign: "night" },
            ".",
          ],
    notRecorded: (day) => [
      `Aucun sommeil n’est enregistré pour la nuit jusqu’au ${day}.`,
    ],
  },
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
    asleep: "Sommeil",
    lastNight: "Dernière nuit",
    noScore: "Aucun score",
    notRecorded: "Aucun sommeil enregistré",
    noTimes: "Heures non enregistrées",
    times: (start, end) => `${start} à ${end}`,
    scoreOf: (score) => `score ${String(score)}`,
    note: "Chaque barre va du coucher au réveil. À l’intérieur, les minutes sont regroupées par phase : l’ordre des phases pendant la nuit n’est pas enregistré.",
    summary: (period, average, over) =>
      `${period} : en moyenne ${average} de sommeil par nuit ${over}, entre sommeil profond, paradoxal, léger et éveil.`,
    noDuration: (period) => `${period} : aucune durée de sommeil.`,
  },
  period: (nights, from, to) => `${String(nights)} nuits du ${from} au ${to}`,
  ring: {
    title: "Score de sommeil",
    reading: (score) => `Score de sommeil : ${String(score)} sur 100`,
    noScore: "Aucun score pour cette nuit",
    above: (points, average, nights) =>
      `${String(points)} de plus que votre moyenne de ${String(average)} sur ${String(nights)} nuits.`,
    below: (points, average, nights) =>
      `${String(points)} de moins que votre moyenne de ${String(average)} sur ${String(nights)} nuits.`,
    same: (average, nights) =>
      `Comme votre moyenne de ${String(average)} sur ${String(nights)} nuits.`,
    best: (score, day, nights) =>
      `Votre meilleur score sur ${String(nights)} nuits : ${String(score)} (${day}).`,
  },
  facts: {
    thatNight: "Cette nuit-là",
    sevenNightAverage: "Moyenne sur 7 nuits",
    average: (nights) => `Moyenne sur ${String(nights)} nuits`,
    averageScore: "Score moyen",
    nightsScored: "Nuits avec un score",
    scored: (scored, nights) => `${String(scored)} sur ${String(nights)}`,
    averageSleep: "Sommeil moyen",
    longest: "Plus longue durée",
    shortest: "Plus courte durée",
  },
  scores: {
    title: (nights) => `Score, ${String(nights)} nuits`,
    summary: (period, average, over) =>
      `${period} : un score moyen de ${String(average)} ${over}.`,
    none: (period) => `${period} : aucun score de sommeil.`,
    lastNight: (score) => `Dernière nuit : ${String(score)}.`,
  },
  stageChart: {
    title: (stage) => `Sommeil ${stage.toLowerCase()} par nuit`,
    awake: "Temps d’éveil par nuit",
    summary: (period, average) => `${period} : ${average} par nuit en moyenne.`,
  },
};
