const plural = (count: number, one: string, several: string): string =>
  `${String(count)} ${count === 1 ? one : several}`;

const days = (count: number): string => plural(count, "day", "days");

export const studioInsights = {
  tabList: "Insights sections",
  tabs: {
    overview: "Overview",
    drivers: "Drivers",
    aftermath: "Aftermath",
    progress: "Progress",
    myCharts: "My charts",
  },
  shortTabs: {
    overview: "Overview",
    drivers: "Drivers",
    aftermath: "Aftermath",
    progress: "Progress",
    myCharts: "My charts",
  },
  period: {
    sinceStart: "Since start",
    sinceStartShort: "All",
    since: (day: string, count: number) => `Since ${day} · ${days(count)}`,
    between: (dates: string, count: number) => `${dates} · ${days(count)}`,
  },
  tabUnits: {
    links: (count: number): string =>
      count === 1 ? "link found" : "links found",
    after: (habit: string) => `after ${habit}`,
    toRecover: "to recover",
    better: "better",
    charts: (count: number): string => (count === 1 ? "chart" : "charts"),
    moreDays: (count: number) =>
      `${String(count)} more ${count === 1 ? "day" : "days"}`,
    notEnough: "not enough days yet",
  },
  values: {
    days,
    atLeastDays: (count: number) => `${String(count)}+ days`,
    noClearEffect: "No clear effect",
    ofTotal: (part: number, total: number) =>
      `${String(part)} of ${String(total)}`,
    rise: (figure: string) => `+${figure}`,
    fall: (figure: string) => `−${figure}`,
  },
  shortHabits: {
    anyAlcoholicDrink: "a drink",
    severalAlcoholicDrinks: "3+ drinks",
    severalCoffees: "2+ coffees",
    manySteps: "10,000+ steps",
    run: "a run",
    gymSession: "a gym session",
    outing: "an outing",
    englishTime: "English time",
    pagesRead: "reading",
    shortNight: "a short night",
  },
  timings: {
    sameDay: "same day",
    followingDay: "following day",
    nextDay: "next day",
    nextNight: "next night",
    oneDayLater: "one day later",
  },
  directions: { together: "together", opposite: "opposite" },
  overview: {
    matrix: "What goes together",
    matrixLine: "Each pair appears once: read a row against a column.",
    larger: "larger = stronger",
    pairName: (
      first: string,
      second: string,
      direction: string,
      timing: string,
      strength: string,
      count: number,
    ) =>
      `${first} and ${second}, ${direction}, ${timing}, ${strength.toLowerCase()}, ${days(count)}`,
    and: "and",
    pair: "Selected pair",
    together: (timing: string) => `They rise and fall together, ${timing}.`,
    opposite: (timing: string) =>
      `When one goes up, the other goes down, ${timing}.`,
    strength: "Strength",
    timing: "Timing",
    basedOn: "Based on",
    neverCause: "A link says two series move together. It is never a cause.",
    showInChart: "Show in the chart",
    scatter: (first: string, second: string, timing: string, count: number) =>
      `${days(count)} of ${first} against ${second}, ${timing}`,
    laterAxis: (series: string, timing: string) => `${series}, ${timing}`,
    firstFour: (selected: number) =>
      `Weekday averages of the first 4 of the ${String(selected)} series switched on.`,
  },
  drivers: {
    modes: "Drivers mode",
    habits: "Habits",
    bestDays: "Best days",
    question: "What goes with a better or worse",
    without: "without",
    with: "with",
    uncertain: "Uncertain",
    uncertainDifference: (difference: string) => `${difference}, uncertain`,
    row: (
      habit: string,
      withValue: string,
      withoutValue: string,
      difference: string,
    ) =>
      `${habit}: ${withValue} with it, ${withoutValue} without it, ${difference}`,
    bestRow: (
      series: string,
      best: string,
      worst: string,
      difference: string,
    ) =>
      `${series}: ${best} on the best days, ${worst} on the worst days, ${difference}`,
    best: "best days",
    worst: "worst days",
  },
  aftermath: {
    after: "After",
    days: ["Day", "+1", "+2", "+3"],
    clearUntil: (moment: string) => `Clear until ${moment}`,
    clearNowhere: "Never clear",
    bar: (moment: string, difference: string, clear: boolean) =>
      `${moment}: ${difference}${clear ? "" : ", not clear"}`,
  },
  progress: {
    headline: (total: number, windowDays: number) =>
      `of ${String(total)} series are better than in your first ${String(windowDays)} days`,
    better: "Better",
    notBetter: "Not better",
    tooFew: "Too few days",
    curve: (series: string, first: string, last: string, verdict: string) =>
      `${series}: ${first} at first, ${last} now, ${verdict.toLowerCase()}`,
  },
  myCharts: {
    newChartHint: "a title, a type, one to four series",
  },
};
