const plural = (count: number, one: string, several: string): string =>
  `${String(count)} ${count === 1 ? one : several}`;

const days = (count: number): string => plural(count, "day", "days");

const runs = (count: number): string => plural(count, "run", "runs");

const weeks = (count: number): string => plural(count, "week", "weeks");

export const studioActivityTabs = {
  title: "Activity",
  tabList: "Activity sections",
  loadFailed: "Couldn't load the activity data",
  noData: "No Garmin data yet. Sync Garmin to import it.",
  tabs: {
    steps: "Steps",
    running: "Running",
  },
  tabUnits: {
    stepsToday: "steps today",
    ofGoal: (goal: string) => `of ${goal} this week`,
    kilometres: "km this week",
  },
  matrix: {
    everyDay: "Every day",
    everyDaySince: (day: string) => `Every day since ${day}`,
    notRecorded: "Not recorded yet",
    noDays: "No day to show yet",
    summary: (count: number, from: string, to: string) =>
      `${days(count)} with steps from ${from} to ${to}.`,
    infoLabel: "Levels of the days",
  },
  steps: {
    today: "Today",
    unit: (steps: number): string => (steps === 1 ? "step" : "steps"),
    segments: (steps: string, reference: string) =>
      `${steps} steps today, of a reference of ${reference}`,
    referenceInfo: "Reference of the segments",
    referenceText: (reference: string, segment: string) =>
      `Each segment is ${segment} steps, up to a fixed reference of ${reference} steps. No step goal is stored.`,
    versusAverage: "vs 30-day average",
    noAverage: "No 30-day average yet",
    noToday: "No steps recorded today",
    noSteps: "No steps recorded",
    matrixKey: {
      label: "Steps of a day",
      below: (steps: string) => `Under ${steps}`,
      between: (low: string, high: string) => `${low} to ${high}`,
      atLeast: (steps: string) => `${steps} or more`,
    },
    averageLabel: "A day, 30 days",
    best: "Best day, 30 days",
    atReference: (reference: string) => `Days at ${reference} or more`,
    ofDays: (count: number) => `of ${String(count)}`,
    noFigure: "No steps in these 30 days",
    averageNote: (count: number) => `over ${days(count)}`,
    perDay: "Steps per day, 30 days",
    perDayInfo: "Steps per day",
    perDayText:
      "Each point is a day; today counts its steps so far. The dashed line is the average of the 7 days ending on each day.",
    perDaySummary: (count: number, average: string) =>
      `${days(count)} with steps, ${average} a day on average.`,
    noPerDay: "No steps in these 30 days",
    dayValue: (steps: string, average: string | null) =>
      average === null ? steps : `${steps} · 7-day average ${average}`,
    byWeekday: "By weekday, 12 weeks",
    byWeekdayInfo: "Steps by weekday",
    byWeekdayText:
      "Average steps of each weekday over the 12 weeks before today, in thousands. The two highest are the brightest.",
    byWeekdaySummary: (best: string) =>
      `Over 12 weeks, ${best} has the most steps on average.`,
    weekdayValue: (steps: string, count: number) =>
      `${steps} on average over ${days(count)}`,
    noWeekday: "No steps in these 12 weeks",
    thousands: (value: string) => `${value}k`,
  },
  running: {
    thisWeek: "This week",
    ofGoal: (goal: string) => `of ${goal}`,
    segments: (kilometres: string, goal: string) =>
      `${kilometres} this week, goal ${goal}`,
    left: (kilometres: string) => `${kilometres} left`,
    reached: "Goal reached",
    weeksAtGoal: (count: number, of: number) =>
      `${String(count)} of the last ${weeks(of)} at goal`,
    goalInfo: "Weekly goal",
    goalText:
      "Weeks run from Monday to Sunday. Each segment is a fifth of the weekly running goal. Weeks at goal count the completed weeks before this one.",
    noGoalInfo: "This week",
    noGoalText:
      "Weeks run from Monday to Sunday. No weekly running goal is set, so the goal is not shown.",
    perWeek: "Kilometers per week",
    perWeekInfo: "Kilometers per week",
    perWeekText: (goal: string | null) =>
      goal === null
        ? "Each bar is a week from Monday to Sunday. The current week is outlined while it is in progress."
        : `Each bar is a week from Monday to Sunday; weeks at the goal of ${goal} are the brightest. The dashed line is the goal. The current week is outlined while it is in progress.`,
    perWeekSummary: (count: number, average: string) =>
      `${weeks(count)}, ${average} a week on average.`,
    weekValue: (kilometres: string, count: number, current: boolean) =>
      `${kilometres} · ${runs(count)}${current ? " · in progress" : ""}`,
    noWeeks: "No run in these weeks",
    thisMonth: (month: string) => `Runs in ${month}`,
    monthNote: (kilometres: string) => kilometres,
    pace: "Pace, last 10 runs",
    paceNote: (count: number) => `over ${runs(count)}`,
    longest: "Longest run, 12 months",
    noRun: "No run in 12 months",
    latest: "Latest runs",
    latestInfo: "Latest runs",
    latestText:
      "The 6 latest runs, newest first: distance, pace and average heart rate. The bars compare their distances.",
    runValue: (date: string, distance: string, pace: string, heart: string) =>
      `${date} · ${distance} · ${pace} · ${heart}`,
    noHeartRate: "no heart rate",
    score: "Score",
    criterion: "Running criterion",
    criterionInfo: "Running criterion",
    criterionText:
      "The running part of the Health pillar of the evolution score, from the distance run against the weekly goal.",
    ofMaximum: (maximum: number) => `of ${String(maximum)}`,
    criterionReading: (points: number, maximum: number) =>
      `${String(points)} of ${String(maximum)} points`,
    noCriterion: "No score yet",
    heartRate: "Running heart rate",
    heartRateNote: (count: number) => `last ${runs(count)}`,
    noHeart: "No heart rate in these runs",
  },
};
