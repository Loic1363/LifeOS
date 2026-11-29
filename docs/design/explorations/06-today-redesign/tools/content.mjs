const PLAN_ACTIONS = ["Done", "Another day", "Decline", "Postpone"];

const SCORE_HISTORY = [
  336, 378, 412, 372, 407, 371, 378, 389, 403, 435, 401, 435, 407, 325, 390,
  385, 439, 493, 575, 625, 670, 687, 731, 808, 774, 813,
];

const pillar = (key, label, parts, points, maximum, criteria) => ({
  key,
  label,
  parts,
  points,
  maximum,
  criteria,
});

const criterion = (label, points, maximum) => ({ label, points, maximum });

export const busyDay = {
  id: "busy",
  date: { short: "Sun 29 Nov", long: "Sunday 29 November", iso: "2026-11-29" },
  now: "21:40",
  score: { total: 831, maximum: 1000 },
  scoreChange: { points: 126, period: "over the last 30 days of habits" },
  scorePillars: [
    pillar("health", "Health", "Sleep, alcohol, running, weight, gym, home", 346, 400, [
      criterion("Sleep", 56, 70),
      criterion("Alcohol", 64, 70),
      criterion("Running", 65, 65),
      criterion("Weight plan", 65, 65),
      criterion("Gym", 51, 65),
      criterion("Home upkeep", 45, 65),
    ]),
    pillar("learning", "Learning", "English, reading, vocabulary", 220, 300, [
      criterion("English episodes", 120, 120),
      criterion("Reading", 92, 120),
      criterion("Vocabulary", 8, 60),
    ]),
    pillar("social", "Social", "People seen", 265, 300, [
      criterion("Outings", 265, 300),
    ]),
  ],
  scoreHistory: [...SCORE_HISTORY, 831],
  openPlans: [
    {
      key: "vacuum",
      title: "Vacuum",
      area: "home",
      category: "Home",
      state: "planned",
      flagged: true,
      value: "Overdue by 2 days",
      detail: "Due since Fri 27 Nov",
      actions: PLAN_ACTIONS,
    },
    {
      key: "tidy",
      title: "Tidy the room",
      area: "home",
      category: "Home",
      state: "planned",
      flagged: false,
      value: "Any time of the day",
      detail: "By Wed 2 Dec at the latest",
      actions: PLAN_ACTIONS,
    },
  ],
  donePlans: [
    {
      key: "longRun",
      title: "Long run",
      area: "activity",
      category: "Running",
      state: "done",
      value: "8 km or more",
      detail: "Done on Sun 29 Nov",
      actions: ["Decline"],
    },
    {
      key: "episodes",
      title: "Weekly episodes",
      area: "learning",
      category: "Series",
      state: "done",
      value: "9 of 5 episodes",
      percent: "180 %",
      detail: "Done on Thu 26 Nov",
      actions: ["Decline"],
    },
    {
      key: "reading",
      title: "Weekly reading",
      area: "learning",
      category: "Reading",
      state: "done",
      value: "190 of 100 pages",
      percent: "190 %",
      detail: "Done on Fri 27 Nov",
      actions: ["Decline"],
    },
  ],
  nextPlan: {
    title: "Home routine",
    area: "gym",
    category: "Gym",
    day: "Mon 30 Nov",
    relativeDay: "Tomorrow",
    time: "18:30 to 19:30",
    note: "18:30 to 19:30",
  },
  calendar: [
    { title: "Weekend in the Ardennes", allDay: true, span: "Fri 27 to Sun 29 Nov" },
    { title: "Dinner at Mum's", allDay: false, start: "19:00", end: "21:30" },
  ],
  tomorrow: [
    { title: "Team meeting", start: "10:00", end: "11:00" },
  ],
  weight: { text: "101", unit: "kg", logged: true },
  weightWeek: { text: "0.6 kg", trend: "down", tone: "positive", phrase: "this week" },
  weightMilestone: {
    title: "Under 100 kg",
    remaining: "1 kg",
    estimate: "about 12 days at your pace",
    fraction: 0.913,
  },
  weightJourney: { lost: "10.5 kg", total: "31.5", toGo: "21 kg", fraction: 0.333 },
  sleepScore: { text: "63", delta: "18", trend: "down", tone: "negative", phrase: "vs 7-day average" },
  sleepNight: { duration: "6 h 28 min", from: "01:10", to: "07:46" },
  run: { distance: "10 km", pace: "5:26 /km", from: "09:30", to: "10:24" },
  runRecord: { title: "Longest run", note: "set this morning" },
  steps: { text: "20,709", phrase: "so far today" },
  runningWeek: { km: "26.1", goal: "20 km", runs: "4 runs", fraction: 1.305, reached: true },
  heartResting: { text: "56", unit: "bpm", delta: "0", phrase: "vs last month" },
  heartRange: { low: "52", high: "167", unit: "bpm" },
  alcoholFree: { slots: [["19", "h"], ["40", "min"]], text: "19 h 40 min", since: "02:00" },
  alcoholLongest: { text: "12 d 23 h", dates: "9 to 21 Nov 2025" },
  alcoholWeek: {
    drinks: "2",
    limit: "7",
    fraction: 2 / 7,
    comparison: "4 fewer",
    comparisonPhrase: "than last week",
    freeDays: "6 of 5 alcohol-free days",
  },
  alcoholEnergy: { kcal: "430 kcal", weight: "≈ 0.06 kg" },
  drinksToday: { alcohol: "No alcohol", water: "2.5 L", coffee: "4 cups", logged: true },
  outing: {
    title: "Museum of fine arts",
    from: "10:45",
    to: "12:45",
    people: "Ines",
    logged: true,
  },
  learningToday: { episodes: "2 episodes in English", pages: "30 pages", logged: true },
  workout: {
    title: "Core and legs",
    start: "19:15",
    end: "19:35",
    sets: "9 sets",
    duration: "20 min",
    logged: true,
  },
  gymWeek: { sessions: "2", target: "3", fraction: 2 / 3 },
  mood: { mood: "4/5", energy: "3/5", logged: true },
  streak: { days: "21", week: "7 days logged this week", longest: "55 days", fraction: 21 / 55 },
  bestSleep: { score: "88", date: "Mon 23 Nov" },
  recovery: {
    sleep: "your lowest sleep score in 8 nights",
    heart: "resting heart rate at its highest in 7 days",
  },
  logState: { logged: 6, sections: 6 },
};

export const quietDay = {
  id: "quiet",
  date: { short: "Sat 5 Dec", long: "Saturday 5 December", iso: "2026-12-05" },
  now: "09:10",
  score: { total: 842, maximum: 1000 },
  scoreChange: { points: 84, period: "over the last 30 days of habits" },
  scorePillars: [
    pillar("health", "Health", "Sleep, alcohol, running, weight, gym, home", 352, 400, [
      criterion("Sleep", 58, 70),
      criterion("Alcohol", 66, 70),
      criterion("Running", 65, 65),
      criterion("Weight plan", 65, 65),
      criterion("Gym", 53, 65),
      criterion("Home upkeep", 45, 65),
    ]),
    pillar("learning", "Learning", "English, reading, vocabulary", 225, 300, [
      criterion("English episodes", 120, 120),
      criterion("Reading", 95, 120),
      criterion("Vocabulary", 10, 60),
    ]),
    pillar("social", "Social", "People seen", 265, 300, [
      criterion("Outings", 265, 300),
    ]),
  ],
  scoreHistory: [...SCORE_HISTORY.slice(1), 831, 842],
  openPlans: [],
  donePlans: [],
  nextPlan: {
    title: "Long run",
    area: "activity",
    category: "Running",
    day: "Sun 6 Dec",
    relativeDay: "Tomorrow",
    time: null,
    note: "8 km or more",
  },
  calendar: [],
  tomorrow: [],
  weight: { text: "100.6", unit: "kg", logged: false, last: "Fri 4 Dec" },
  weightWeek: { text: "0.4 kg", trend: "down", tone: "positive", phrase: "this week" },
  weightMilestone: {
    title: "Under 100 kg",
    remaining: "0.6 kg",
    estimate: "about 8 days at your pace",
    fraction: 0.948,
  },
  weightJourney: { lost: "10.9 kg", total: "31.5", toGo: "20.6 kg", fraction: 0.346 },
  sleepScore: { text: "84", delta: "4", trend: "up", tone: "positive", phrase: "vs 7-day average" },
  sleepNight: { duration: "8 h 36 min", from: "00:20", to: "08:56" },
  run: null,
  runRecord: null,
  steps: { text: "310", phrase: "so far today" },
  runningWeek: { km: "14.2", goal: "20 km", runs: "2 runs", fraction: 0.71, reached: false },
  heartResting: { text: "53", unit: "bpm", delta: "1", phrase: "below last month" },
  heartRange: { low: "47", high: "88", unit: "bpm" },
  alcoholFree: {
    slots: [["6", "d"], ["7", "h"], ["10", "min"]],
    text: "6 d 7 h 10 min",
    since: "Sun 29 Nov, 02:00",
  },
  alcoholLongest: { text: "12 d 23 h", dates: "9 to 21 Nov 2025" },
  alcoholWeek: {
    drinks: "0",
    limit: "7",
    fraction: 0,
    comparison: "Alcohol-free so far",
    comparisonPhrase: "",
    freeDays: "5 of 5 alcohol-free days",
  },
  alcoholEnergy: { kcal: "0 kcal", weight: "≈ 0 kg" },
  drinksToday: { logged: false },
  outing: { logged: false },
  learningToday: { logged: false, weekPages: "70 of 100 pages", weekEpisodes: "4 of 5 episodes" },
  workout: { logged: false },
  gymWeek: { sessions: "3", target: "3", fraction: 1 },
  mood: { logged: false },
  streak: { days: "26", week: "5 days logged this week", longest: "55 days", fraction: 26 / 55 },
  bestSleep: { score: "88", date: "Mon 23 Nov" },
  recovery: null,
  logState: { logged: 0, sections: 6 },
};

export function countingFacts(day) {
  const taken = new Map();
  const facts = new Proxy(day, {
    get(target, key) {
      if (key === "isLogged") {
        return (name) => target[name].logged;
      }
      if (typeof key === "string" && key in target) {
        taken.set(key, (taken.get(key) ?? 0) + 1);
      }
      return target[key];
    },
  });
  const GENERAL = ["id", "date", "now"];
  return {
    facts,
    report() {
      const names = Object.keys(day).filter((key) => !GENERAL.includes(key));
      return {
        shown: names.filter((key) => taken.has(key)),
        twice: names.filter((key) => (taken.get(key) ?? 0) > 1),
        absent: names.filter((key) => !taken.has(key)),
      };
    },
  };
}
