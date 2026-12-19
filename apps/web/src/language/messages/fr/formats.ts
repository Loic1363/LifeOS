import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count, figure, isOne } = toolsOf("fr");

function regular(one: string): Noun {
  return { one, several: `${one}s` };
}

function unchanging(noun: string): Noun {
  return { one: noun, several: noun };
}

const nouns: Messages["formats"]["nouns"] = {
  book: regular("livre"),
  coin: regular("pièce"),
  cup: regular("tasse"),
  day: regular("jour"),
  drink: regular("verre"),
  episode: regular("épisode"),
  exercise: regular("exercice"),
  item: regular("élément"),
  meaning: unchanging("sens"),
  month: unchanging("mois"),
  outing: regular("sortie"),
  page: regular("page"),
  point: regular("point"),
  rep: unchanging("rép."),
  run: regular("course"),
  session: regular("séance"),
  set: regular("série"),
  sighting: regular("rencontre"),
  standardUnit: { one: "unité standard", several: "unités standard" },
  step: unchanging("pas"),
  time: unchanging("fois"),
  video: regular("vidéo"),
  viewing: regular("visionnage"),
  week: regular("semaine"),
  word: regular("mot"),
  workout: regular("séance"),
};

function listed(words: readonly string[]): string {
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} et ${words.at(-1) ?? ""}`;
}

export const formats: Messages["formats"] = {
  nouns,
  listed,
  ordinal: (value) => (value === 1 ? "1er" : `${String(value)}e`),
  span: (from, to) => `${from} à ${to}`,
  date: {
    today: "Aujourd’hui",
    yesterday: "Hier",
    daysAgo: (days) => `Il y a ${count(days, nouns.day)}`,
    justNow: "à l’instant",
    minutesAgo: (minutes) => `il y a ${figure(minutes)} min`,
    hoursAgo: (hours) => `il y a ${figure(hours)} h`,
    onDayAt: (day, time) => `le ${day} à ${time}`,
    shortWeek: (number) => `S${number}`,
    week: (number) => `Semaine ${String(number)}`,
  },
  quantity: {
    ofMax: (amount, max) => `${amount} sur ${max} max`,
    kilogramsMoved: (kilograms, verb) =>
      verb === "gained"
        ? `${figure(kilograms)} kg pris`
        : `${figure(kilograms)} kg ${isOne(kilograms) ? "perdu" : "perdus"}`,
    ofTotal: (total) => `sur ${total}`,
    toGo: (amount) => `encore ${amount}`,
    perWeek: (amount) => `${amount}/semaine`,
    share: (percent) => `${percent} %`,
    onTheTargetDate: "à la date visée",
    early: (time) => `${time} d’avance`,
    late: (time) => `${time} de retard`,
  },
  files: {
    byteUnits: ["o", "Ko", "Mo", "Go", "To"],
    driveSpace: (free, total) => `${free} libres sur ${total}`,
    selected: (items) =>
      count(items, { one: "sélectionné", several: "sélectionnés" }),
    progress: (sent, total) => `${sent} sur ${total}`,
  },
  gym: {
    noWorkout: "Aucune séance",
    perSide: (sideNoun) => `par ${sideNoun}`,
    sessionsOf: (sessions, target) =>
      `${count(sessions, nouns.session)} sur ${figure(target)}`,
    rest: (time) => `Repos ${time}`,
  },
  learning: {
    episodePosition: (season, episode, total) =>
      `${season} · ${episode} sur ${figure(total)}`,
    episodesWatched: (watched, total) =>
      `${count(watched, nouns.episode)} sur ${figure(total)}`,
    notStarted: "Pas commencé",
    page: (page) => `Page ${String(page)}`,
    pagesOf: (page, total) => `${count(page, nouns.page)} sur ${figure(total)}`,
    sinceYear: (year) => `Depuis ${String(year)}`,
    timesMet: (sightings) =>
      sightings === 0
        ? "Pas encore rencontré"
        : `Rencontré ${count(sightings, nouns.time)}`,
    pageReference: (page) => `p. ${String(page)}`,
  },
  milestones: {
    countOf: (amount, total) => `${amount} sur ${total}`,
  },
  outings: {
    none: "Aucune sortie",
    with: (people) => `avec ${people}`,
    from: (start) => `à partir de ${start}`,
    endsNextDay: (range) => `${range}, fin le lendemain`,
    weeklyTarget: (amount) => `${amount} par semaine`,
    inDays: (amount, days) => `${amount} en ${count(days, nouns.day)}`,
  },
  plans: {
    categories: {
      home: "Maison",
      gym: "Gym",
      running: "Course à pied",
      reading: "Lecture",
      series: "Séries",
      other: "Autre",
    },
    states: {
      planned: "Prévue",
      done: "Faite",
      declined: "Refusée",
      postponed: "Reportée",
      missed: "Manquée",
    },
    everyDay: "Tous les jours",
    everyWeekdays: (days) => `Tous les ${listed(days.map((day) => `${day}s`))}`,
    everyWeeks: (weeks) =>
      `Toutes les ${figure(weeks)} semaines, tous les jours`,
    everyWeeksOn: (weeks, days) =>
      `Toutes les ${figure(weeks)} semaines, ${listed(days.map((day) => `le ${day}`))}`,
    perMonth: "par mois",
    perWeek: "par semaine",
    perWeeks: (weeks) => `toutes les ${figure(weeks)} semaines`,
    at: (time) => ` à ${time}`,
    until: (day) => `, jusqu’au ${day}`,
    progress: (amount, target) => `${amount} sur ${target}`,
    noStreak: "Aucune d’affilée",
    inARow: (times) => `${figure(times)} d’affilée`,
    orMore: (amount) => `${amount} ou plus`,
    doneOn: (day) => `Faite le ${day}`,
    postponedFrom: (day) => `Reportée du ${day}`,
    done: (times) => count(times, { one: "faite", several: "faites" }),
    declined: (times) => count(times, { one: "refusée", several: "refusées" }),
    missed: (times) => count(times, { one: "manquée", several: "manquées" }),
    inThirtyDays: (outcomes) => `${outcomes} en 30 jours`,
    kept: (done, settled) =>
      `${count(done, { one: "tenue", several: "tenues" })} sur ${figure(settled)}`,
  },
  stretch: {
    units: {
      months: "mois",
      days: "j",
      hours: "h",
      minutes: "min",
      seconds: "s",
    },
    since: (day) => `depuis le ${day}`,
  },
  updates: {
    expiredDaysAgo: (days) =>
      isOne(days)
        ? "a expiré hier"
        : `a expiré il y a ${count(days, nouns.day)}`,
    expiresToday: "expire aujourd’hui",
    expiresIn: (days) =>
      isOne(days) ? "expire demain" : `expire dans ${count(days, nouns.day)}`,
  },
  videos: {
    weekTotal: (total, goal) => `${total} sur ${goal}`,
    seriesTime: (time, episodes) => `Séries ${time} (${episodes})`,
    videoTime: (time, videos) => `Vidéos ${time} (${videos})`,
    episodeCountsAs: (minutes) =>
      `Un épisode compte pour ${figure(minutes)} min`,
    weeklyGoal: (time) => `${time} d’anglais par semaine`,
  },
  statistics: {
    onFive: (value) => `${value} / 5`,
    unitLabels: {
      kilograms: "kg",
      score: "sur 100",
      seconds: "heures",
      steps: "pas",
      metres: "km",
      beatsPerMinute: "bpm",
      drinks: "verres",
      cups: "tasses",
      millilitres: "L",
      outings: "sorties",
      outOfFive: "sur 5",
      sets: "séries",
      pages: "pages",
      words: "mots",
    },
  },
};
