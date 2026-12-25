import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const NIGHT: Noun = { one: "nuit", several: "nuits" };

const nights = (number: number): string => count(number, NIGHT);

const withDuration = (text: string, duration: string | null): string =>
  duration === null ? text : `${text} (${duration})`;

export const studioSleepTabs: Messages["studioSleepTabs"] = {
  tabList: "Parties du sommeil",
  tabs: {
    "last-night": "Dernière nuit",
    duration: "Durée",
    stages: "Phases",
    schedule: "Horaires",
  },
  tabUnits: {
    average: (number) => `moy. ${nights(number)}`,
    deep: "profond, dernière nuit",
    asleep: "endormi",
  },
  noNight: "Aucune nuit enregistrée",
  notRecorded: "Non enregistrée",
  noScore: "Sans score",
  noTimes: "Heures non enregistrées",
  inNights: (number) => `en ${nights(number)}`,
  nightsShort: (number) => `${String(number)} n.`,
  average: (value, number) => `Moy. ${value} · ${String(number)} n.`,
  bestIn: (number) => `Record en ${nights(number)}`,
  fewestIn: (number) => `Le moins en ${nights(number)}`,
  lastNight: {
    slept: "Vous avez dormi",
    times: (from, to) => `${from} → ${to}`,
    score: (score) => `Score ${String(score)} sur 100`,
    compared: (score, comparison, points, number) =>
      comparison === "same"
        ? `${score} · égal à la moy. sur ${String(number)} n.`
        : `${score} · ${String(points)} ${comparison === "above" ? "au-dessus" : "en dessous"} de la moy. sur ${String(number)} n.`,
    stagesOfLastNight: "Dernière nuit",
    stagesOfThatNight: "Cette nuit-là",
    dial: {
      label: (from, to, duration) =>
        `Cadran de 24 h : endormi ${from}, levé ${to}, ${duration}`,
      withoutTimes: (duration) =>
        `Cadran de 24 h : heures non enregistrées, ${duration}`,
      notRecorded: "Cadran de 24 h : nuit non enregistrée",
      hover: (from, to) => `Endormi ${from} · levé ${to}`,
      score: "Score",
      versus: (gap, comparison, number) =>
        comparison === "same"
          ? `Égal à la moy. sur ${String(number)} n.`
          : `${gap} face à la moy. sur ${String(number)} n.`,
    },
    compare: {
      label: "Comparer les phases avec",
      periods: {
        previous: { short: "Veille", name: "Nuit de la veille" },
        week: { short: "7 n", name: "Moyenne sur 7 nuits" },
        month: { short: "30 n", name: "Moyenne sur 30 nuits" },
      },
      lastNight: "nuit",
      thatNight: "nuit",
      same: "=",
      periodNights: (number) => `${String(number)} n`,
      reading: (period, share, duration, night, nightShare, nightDuration) => [
        withDuration(`${period} ${share}`, duration),
        withDuration(`→ ${night} ${nightShare}`, nightDuration),
      ],
    },
    showNights: (number) => `Afficher ${nights(number)}`,
    scoreEveryNight: "Score de chaque nuit",
    scoreAverage: (average, scored, number) =>
      `Moy. ${String(average)} · ${String(scored)} sur ${String(number)} n.`,
    best: (score) => `Record ${String(score)}`,
    shortAverage: (average, scored, number) =>
      average === null
        ? `${nights(number)} : aucun score`
        : `${nights(number)} : moy. ${String(average)}, ${String(scored)} sur ${String(number)} notées`,
    bestNight: (number) => `Record en ${nights(number)}`,
    scoreOf: (score) => `Score ${String(score)}`,
    header: {
      average: "moy.",
      best: "record",
      nights: (number) => `${String(number)} n`,
      info: "Légende des carrés",
    },
    key: {
      levels: {
        below: (value) => `Moins de ${String(value)}`,
        between: (from, to) => `${String(from)} à ${String(to)}`,
        atLeast: (value) => `${String(value)} et plus`,
      },
      markers: {
        star: "Jour férié ou réveillon",
        sun: "Congé",
        people: "Sortie",
        glass: "Boissons alcoolisées",
      },
    },
    reasons: {
      publicDays: {
        "new-years-day": "Jour de l’An",
        "easter-monday": "Lundi de Pâques",
        "labour-day": "Fête du Travail",
        "ascension-day": "Ascension",
        "whit-monday": "Lundi de Pentecôte",
        "national-day": "Fête nationale",
        assumption: "Assomption",
        "all-saints-day": "Toussaint",
        "armistice-day": "Armistice",
        "christmas-eve": "Réveillon de Noël",
        "christmas-day": "Noël",
        "new-years-eve": "Réveillon du Nouvel An",
      },
      dayOff: "Congé",
      outings: (number) =>
        number === 1
          ? "Sortie"
          : count(number, { one: "sortie", several: "sorties" }),
      drinks: (number) => count(number, { one: "verre", several: "verres" }),
    },
    hoursPerNight: "Heures par nuit",
    hoursAndScorePerNight: "Heures et score par nuit",
    hours: (figure) => `${figure} h`,
    barScore: (score) => `score ${String(score)}`,
    barNoScore: "sans score",
    scorePerWeek: "Score par semaine",
    weekAverage: (score) => `score moyen ${String(score)}`,
    weekNoScore: "Sans score",
  },
  duration: {
    average: (number) => `Moyenne, ${nights(number)}`,
    noTarget: "Aucun objectif",
    gap: (sign, duration) => `${sign}${duration} par nuit`,
    gapValue: (sign, duration) => `${sign}${duration}`,
    aNight: "par nuit",
    lastNights: (number) => `Les ${nights(number)} dernières`,
    againstGoal: (number, goal) =>
      `Les ${nights(number)} dernières face à votre objectif de ${goal}`,
    atGoal: "à l’objectif",
    averageLabel: "Moyenne",
    nightAverage: (number) => `Moyenne sur ${nights(number)}`,
    header: {
      longest: "plus longue",
    },
    spoken: {
      average: (duration, recorded, number) =>
        `Moy. ${duration} · ${String(recorded)} sur ${String(number)} n`,
      longest: (duration) => `La plus longue ${duration}`,
      week: (duration, recorded, number) =>
        duration === null
          ? `${nights(number)} : non enregistrées`
          : `${nights(number)} : moy. ${duration}, ${String(recorded)} sur ${String(number)} enregistrées`,
    },
    hourLevels: {
      below: (hours) => `Moins de ${String(hours)} h`,
      between: (from, to) => `${String(from)} à ${String(to)} h`,
      atLeast: (hours) => `${String(hours)} h et plus`,
    },
    everyNight: "Heures de chaque nuit",
    longest: "La plus longue",
    shortest: "La plus courte",
    missed: "Manque cette semaine",
    underTarget: "sous l’objectif",
    missedReading: (duration) => `${duration} sous l’objectif cette semaine`,
  },
  stages: {
    deepLastNight: "Profond, dernière nuit",
    deepThatNight: "Profond, cette nuit-là",
    ofTheNight: (share) => `${share} de la nuit`,
    lastNights: (number) => `Phases, ${nights(number)}`,
    deepEveryNight: "Sommeil profond de chaque nuit",
    deepPerNight: "Sommeil profond par nuit",
    remPerNight: "Paradoxal par nuit",
    boxLead: (number) => nights(number),
    longest: (duration, day) => `Le plus ${duration}, ${day}`,
    shortest: (duration, day) => `Le moins ${duration}, ${day}`,
    shareOfDeep: (share) => `profond ${share}`,
    deepShare: (share) => `profond · ${share}`,
    versusMonth: (difference, number) =>
      `${difference} face à ${String(number)} n`,
    rowBest: (number) => `record en ${nights(number)}`,
    ringLabel: (parts) => `Phases de la nuit : ${parts.join(", ")}`,
    arcPart: (stage, duration, share) => `${stage} ${duration} (${share})`,
    lastNightsOf: (stage, number) => `${stage}, ${nights(number)}`,
  },
  schedule: {
    asleepLastNight: "Endormi, dernière nuit",
    asleepThatNight: "Endormi, cette nuit-là",
    fromAverage: (duration, comparison) =>
      comparison === "same"
        ? "À votre moyenne"
        : `${duration} ${comparison === "above" ? "après" : "avant"} votre moyenne`,
    upAt: (time) => `Levé à ${time}`,
    bedToWake: (number) => `Du coucher au réveil, ${nights(number)}`,
    asleep: "Endormi",
    after: (time) => `Après ${time}`,
    range: (from, to) => `${from} à ${to}`,
    late: "tard",
    averageAsleep: "Endormi en moyenne",
    averageUp: "Levé en moyenne",
    regularity: "Régularité",
    spread: (minutes) => `± ${minutes}`,
    moreRegular: "plus régulier",
    lessRegular: "moins régulier",
    asRegular: "aussi régulier",
    bedtimeEveryNight: "Coucher de chaque nuit",
    asleepPerNight: "Endormi par nuit",
    latePerWeek: "Nuits tardives par semaine",
    lateNights: (number) =>
      count(number, { one: "nuit tardive", several: "nuits tardives" }),
    noGoal: "Aucun objectif",
  },
  matrix: {
    lower: "Plus bas",
    higher: "Plus haut",
    shorter: "Plus court",
    longer: "Plus long",
    earlier: "Plus tôt",
    later: "Plus tard",
    summary: (period, recorded, notRecorded) =>
      [
        `${period} : ${count(recorded, { one: "nuit enregistrée", several: "nuits enregistrées" })}`,
        ...(notRecorded === 0
          ? []
          : [
              count(notRecorded, {
                one: "non enregistrée",
                several: "non enregistrées",
              }),
            ]),
      ].join(", ") + ".",
  },
  summaries: {
    columns: (title, number) => `${title}, les ${nights(number)} dernières.`,
    weeks: (title, number) =>
      `${title}, les ${count(number, { one: "semaine", several: "semaines" })} dernières.`,
    nights: (number) => `Les ${nights(number)} dernières, une ligne par nuit.`,
  },
};
