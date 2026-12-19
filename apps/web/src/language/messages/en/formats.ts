import { toolsOf, type Noun } from "../../language-tools";

const { count, figure, isOne } = toolsOf("en");

function regular(one: string): Noun {
  return { one, several: `${one}s` };
}

const nouns = {
  book: regular("book"),
  coin: regular("coin"),
  cup: regular("cup"),
  day: regular("day"),
  drink: regular("drink"),
  episode: regular("episode"),
  exercise: regular("exercise"),
  item: regular("item"),
  meaning: regular("meaning"),
  month: regular("month"),
  outing: regular("outing"),
  page: regular("page"),
  point: regular("point"),
  rep: regular("rep"),
  run: regular("run"),
  session: regular("session"),
  set: regular("set"),
  sighting: regular("sighting"),
  standardUnit: regular("standard unit"),
  step: regular("step"),
  time: regular("time"),
  video: regular("video"),
  viewing: regular("viewing"),
  week: regular("week"),
  word: regular("word"),
  workout: regular("workout"),
};

const ORDINAL_SUFFIXES: Readonly<Record<number, string>> = {
  1: "st",
  2: "nd",
  3: "rd",
};
const TEENS_FROM = 11;
const TEENS_TO = 13;

function ordinal(value: number): string {
  const lastTwo = value % 100;
  const suffix =
    lastTwo >= TEENS_FROM && lastTwo <= TEENS_TO
      ? "th"
      : (ORDINAL_SUFFIXES[value % 10] ?? "th");
  return `${String(value)}${suffix}`;
}

export const formats = {
  nouns,
  listed: (words: readonly string[]) =>
    words.length < 2
      ? words.join("")
      : `${words.slice(0, -1).join(", ")} and ${words.at(-1) ?? ""}`,
  ordinal,
  span: (from: string, to: string) => `${from} to ${to}`,
  date: {
    today: "Today",
    yesterday: "Yesterday",
    daysAgo: (days: number) => `${String(days)} days ago`,
    justNow: "just now",
    minutesAgo: (minutes: number) => `${String(minutes)} min ago`,
    hoursAgo: (hours: number) => `${String(hours)} h ago`,
    onDayAt: (day: string, time: string) => `on ${day} at ${time}`,
    shortWeek: (number: string) => `W${number}`,
    week: (number: number) => `Week ${String(number)}`,
  },
  quantity: {
    ofMax: (amount: string, max: string) => `${amount} of ${max} max`,
    kilogramsMoved: (kilograms: number, verb: "lost" | "gained") =>
      `${figure(kilograms)} kg ${verb}`,
    ofTotal: (total: string) => `of ${total}`,
    toGo: (amount: string) => `${amount} to go`,
    perWeek: (amount: string) => `${amount}/week`,
    share: (percent: string) => `${percent}%`,
    onTheTargetDate: "on the target date",
    early: (time: string) => `${time} early`,
    late: (time: string) => `${time} late`,
  },
  files: {
    byteUnits: ["B", "KB", "MB", "GB", "TB"],
    driveSpace: (free: string, total: string) => `${free} free of ${total}`,
    selected: (items: number) => `${String(items)} selected`,
    progress: (sent: string, total: string) => `${sent} of ${total}`,
  },
  gym: {
    noWorkout: "No workout",
    perSide: (sideNoun: string) => `per ${sideNoun}`,
    sessionsOf: (sessions: number, target: number) =>
      `${String(sessions)} of ${count(target, nouns.session)}`,
    rest: (time: string) => `Rest ${time}`,
  },
  learning: {
    episodePosition: (season: string, episode: string, total: number) =>
      `${season} · ${episode} of ${String(total)}`,
    episodesWatched: (watched: number, total: number) =>
      `${String(watched)} of ${count(total, nouns.episode)}`,
    notStarted: "Not started",
    page: (page: number) => `Page ${String(page)}`,
    pagesOf: (page: number, total: number) =>
      `${String(page)} of ${count(total, nouns.page)}`,
    sinceYear: (year: number) => `Since ${String(year)}`,
    timesMet: (sightings: number) => {
      if (sightings === 0) {
        return "Not met yet";
      }
      return sightings === 1 ? "Met once" : `Met ${String(sightings)} times`;
    },
    pageReference: (page: number) => `p. ${String(page)}`,
  },
  milestones: {
    countOf: (amount: string, total: string) => `${amount} of ${total}`,
  },
  outings: {
    none: "No outing",
    with: (people: string) => `with ${people}`,
    from: (start: string) => `from ${start}`,
    endsNextDay: (range: string) => `${range}, ends next day`,
    weeklyTarget: (amount: string) => `${amount} a week`,
    inDays: (amount: string, days: number) =>
      `${amount} in ${String(days)} days`,
  },
  plans: {
    categories: {
      home: "Home",
      gym: "Gym",
      running: "Running",
      reading: "Reading",
      series: "Series",
      other: "Other",
    },
    states: {
      planned: "Planned",
      done: "Done",
      declined: "Declined",
      postponed: "Postponed",
      missed: "Missed",
    },
    everyDay: "Every day",
    everyWeekdays: (days: readonly string[]) => `Every ${formatsListed(days)}`,
    everyWeeks: (weeks: number) => `Every ${String(weeks)} weeks, every day`,
    everyWeeksOn: (weeks: number, days: readonly string[]) =>
      `Every ${String(weeks)} weeks on ${formatsListed(days)}`,
    perMonth: "a month",
    perWeek: "a week",
    perWeeks: (weeks: number) => `every ${String(weeks)} weeks`,
    at: (time: string) => ` at ${time}`,
    until: (day: string) => `, until ${day}`,
    progress: (amount: string, target: string) => `${amount} of ${target}`,
    noStreak: "No streak",
    inARow: (times: number) => `${String(times)} in a row`,
    orMore: (amount: string) => `${amount} or more`,
    doneOn: (day: string) => `Done on ${day}`,
    postponedFrom: (day: string) => `Postponed from ${day}`,
    done: (times: number) => `${String(times)} done`,
    declined: (times: number) => `${String(times)} declined`,
    missed: (times: number) => `${String(times)} missed`,
    inThirtyDays: (outcomes: string) => `${outcomes} in 30 days`,
    kept: (done: number, settled: number) =>
      `${String(done)} of ${String(settled)} kept`,
  },
  stretch: {
    units: {
      months: "mo",
      days: "d",
      hours: "h",
      minutes: "min",
      seconds: "s",
    },
    since: (day: string) => `since ${day}`,
  },
  updates: {
    expiredDaysAgo: (days: number) =>
      isOne(days) ? "expired yesterday" : `expired ${String(days)} days ago`,
    expiresToday: "expires today",
    expiresIn: (days: number) =>
      isOne(days) ? "expires tomorrow" : `expires in ${String(days)} days`,
  },
  videos: {
    weekTotal: (total: string, goal: string) => `${total} of ${goal}`,
    seriesTime: (time: string, episodes: string) =>
      `Series ${time} (${episodes})`,
    videoTime: (time: string, videos: string) => `Videos ${time} (${videos})`,
    episodeCountsAs: (minutes: number) =>
      `An episode counts as ${String(minutes)} min`,
    weeklyGoal: (time: string) => `${time} of English a week`,
  },
  statistics: {
    onFive: (value: string) => `${value} / 5`,
    unitLabels: {
      kilograms: "kg",
      score: "out of 100",
      seconds: "hours",
      steps: "steps",
      metres: "km",
      beatsPerMinute: "bpm",
      drinks: "drinks",
      cups: "cups",
      millilitres: "L",
      outings: "outings",
      outOfFive: "out of 5",
      sets: "sets",
      pages: "pages",
      words: "words",
    },
  },
};

function formatsListed(words: readonly string[]): string {
  return formats.listed(words);
}
