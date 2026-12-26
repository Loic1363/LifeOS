const plural = (count: number, one: string, several: string): string =>
  `${String(count)} ${count === 1 ? one : several}`;

const routines = (count: number): string =>
  plural(count, "routine", "routines");

export const studioToday = {
  regions: {
    greeting: "Greeting",
    score: "Evolution score",
    figures: "Key figures and weekly targets",
  },
  greeting: {
    morning: (name: string) => `Good morning, ${name}`,
    afternoon: (name: string) => `Good afternoon, ${name}`,
    evening: (name: string) => `Good evening, ${name}`,
    night: (name: string) => `Good night, ${name}`,
    withoutName: {
      morning: "Good morning",
      afternoon: "Good afternoon",
      evening: "Good evening",
      night: "Good night",
    },
    fallback: "Here is your day.",
    otherDayFallback: "Here is that day.",
    clauses: {
      sleep: (duration: string) => `${duration} of sleep`,
      sleepWithScore: (duration: string, score: string) =>
        `${duration} of sleep (score ${score})`,
      routinesToday: (count: number, first: string) =>
        count === 1
          ? `1 routine today: ${first}`
          : `${routines(count)} today, starting with ${first}`,
      withoutDrink: (days: number) =>
        `${plural(days, "day", "days")} without a drink`,
      routinesLeft: (count: number) => `${routines(count)} left`,
      scoreUp: (points: number, days: number) =>
        `a score up ${plural(points, "point", "points")} in ${String(days)} days`,
      scoreDown: (points: number, days: number) =>
        `a score down ${plural(points, "point", "points")} in ${String(days)} days`,
      scoreUnchanged: (days: number) =>
        `a score unchanged in ${String(days)} days`,
      routinesBeforeBed: (count: number) =>
        `${routines(count)} left before bed`,
      stepsSoFar: (steps: string) => `${steps} steps so far today`,
      bedtime: (time: string) => `your bedtime goal is ${time}`,
      stillOpen: (name: string) => `${name} is still open`,
      routinesDone: (done: number, count: number) =>
        `${String(done)} of ${routines(count)} done`,
      steps: (steps: string) => `${steps} steps`,
    },
  },
  score: {
    centre: (level: string, change: string, days: number) =>
      `Level ${level} · ${change} in ${String(days)} days`,
    centreWithoutChange: (level: string) => `Level ${level}`,
    outOf: (maximum: string) => `out of ${maximum}`,
    points: (points: string, maximum: string) => `${points} / ${maximum}`,
    rowSummary: (
      pillar: string,
      points: string,
      maximum: string,
      share: string,
      change: string,
      days: number,
    ) =>
      `${pillar}: ${points} of ${maximum} points, ${share}, ${change} in ${String(days)} days`,
    ringsSummary: (score: string, maximum: string, rows: readonly string[]) =>
      `Evolution score ${score} out of ${maximum}. ${rows.join(". ")}.`,
  },
  road: {
    onTheRoad: "on the road",
    driving: "driving",
    stops: "stops",
    oneStop: "stop",
    week: "Week",
    month: "Month",
    year: "Year",
    home: "Home",
  },
  list: {
    heading: "Left today",
  },
  strip: {
    weight: "Weight",
    sleepScore: "Sleep score",
    steps: "Steps",
    restingHeartRate: "Resting HR",
    alcoholFree: "Alcohol-free",
    targets: {
      gym: "Gym",
      englishEpisodes: "English",
      reading: "Reading",
      alcoholFreeDays: "Dry days",
      running: "Running",
    },
    recent: (label: string) => `${label}, recent values`,
  },
};
