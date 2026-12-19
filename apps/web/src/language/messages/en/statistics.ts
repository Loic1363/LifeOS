function timesText(count: number, one: string): string {
  return `${String(count)} ${count === 1 ? one : `${one}s`}`;
}

function daysText(days: number): string {
  return timesText(days, "day");
}

function moreDaysText(days: number): string {
  return `${String(days)} more ${days === 1 ? "day" : "days"}`;
}

const NEEDED_PLACES = {
  inAll: "",
  withIt: " with it",
  withoutIt: " without it",
  amongBest: " among the best",
  amongWorst: " among the worst",
  inBaseline: " in the baseline",
  inFirstDays: " in the first 14",
  inLastDays: " in the last 14",
};

export type NeededPlace = keyof typeof NEEDED_PLACES;

export interface NeededDays {
  readonly days: number;
  readonly place: NeededPlace;
}

export const statistics = {
  title: "Insights",
  section: "Statistics",
  loadFailed: "Couldn't load the insights",
  tabs: {
    overview: "Overview",
    allSeries: "All series",
    myCharts: "My charts",
    drivers: "Drivers",
    bestDays: "Best days",
    aftermath: "Aftermath",
    progress: "Progress",
  },
  series: {
    weight: "Weight",
    sleepScore: "Sleep score",
    sleepDuration: "Sleep duration",
    deepSleep: "Deep sleep",
    lightSleep: "Light sleep",
    remSleep: "REM sleep",
    awakeTime: "Time awake",
    steps: "Steps",
    runningDistance: "Running",
    restingHeartRate: "Resting heart rate",
    stress: "Stress",
    bodyBattery: "Body Battery",
    alcoholicDrinks: "Alcoholic drinks",
    coffee: "Coffee",
    water: "Water",
    outings: "Outings",
    mood: "Mood",
    energy: "Energy",
    gymSets: "Gym sets",
    englishTime: "English time",
    pagesRead: "Pages read",
    newWords: "New words",
  },
  moodAndEnergy: "Mood and energy",
  days: daysText,
  noValue: "no value",
  period: {
    label: "Period",
    sinceUnknownStart: "Since the start",
    optionSince: (day: string) => `Since ${day}`,
    since: (day: string) => `since ${day}`,
    overLastDays: (days: number) => `over the last ${daysText(days)}`,
    short: (days: number) => `${String(days)} d`,
    dates: (first: string, last: string) => `${first} to ${last}`,
    withDays: (dates: string, days: number) => `${dates}, ${daysText(days)}`,
    withDaysOf: (dates: string, days: number, asked: number) =>
      `${dates}, ${String(days)} of ${String(asked)} days`,
    startsAtStart: "The period starts at your start date.",
  },
  overview: {
    chart: "Series together",
    chartNote: "Each line runs from its own lowest to its own highest value.",
    emptyChart: "No value for these series in this period",
    smoothed: "7-day average",
    weekdays: "Weekday averages",
    links: "Strongest links",
    today: "Today",
    thisWeek: "This week",
    nothingToday: "Nothing reliable to say today.",
    nothingThisWeek: "Nothing reliable to say this week.",
    linksNeed: (period: string, days: number) =>
      `Links ${period} need ${moreDaysText(days)}.`,
    strengths: { light: "Light", clear: "Clear", strong: "Strong" },
    showMore: (hidden: number) => `Show ${String(hidden)} more`,
    showFewer: "Show fewer",
    showSince: (day: string) => `Show since ${day}`,
    linkMinimum: (days: number) =>
      `Links need ${String(days)} days with both values.`,
    noSharedDay: (days: number) =>
      `No two series share a day yet: ${moreDaysText(days)}.`,
    closestPair: (shared: number, days: number) =>
      `The closest pair has ${String(shared)}: ${moreDaysText(days)}.`,
    noLink: (period: string) =>
      `No reliable link ${period}. A link is listed only when chance is an unlikely explanation.`,
    tooFewForLinks: (days: number) =>
      `${daysText(days)} ${days === 1 ? "is" : "are"} too few for links.`,
    tooFewForMostLinks: (days: number) =>
      `${daysText(days)} ${days === 1 ? "is" : "are"} too few for most links.`,
    noData: (period: string) =>
      `No daily value ${period}. Log a day or sync Garmin, and the series appear here.`,
    summary: (dates: string, series: readonly string[]) =>
      `${dates}. ${series.join(". ")}.`,
    seriesOfChart: "Series of the chart",
    seriesPicker: "Series",
    chartPicker: "Chart",
    addSeries: "Add series",
    remove: (series: string) => `Remove ${series}`,
  },
  board: {
    title: "All series together",
    presets: "Presets",
    presetNames: {
      main: "Main",
      sleep: "Sleep",
      body: "Body",
      habits: "Habits",
      learning: "Learning",
      all: "All",
      none: "None",
    },
    rows: "Series one by one",
    noSeriesSelected: "No series is switched on. Choose a preset or a series.",
    noValueSelected: "No value in this period for the series switched on.",
    noValueInPeriod: "No value in this period",
    dailyNote: "Daily values: a day without a value is a gap.",
    averagedNote:
      "7-day averages: with fewer than 4 values in 7 days, the line has a gap.",
    ownScaleNote:
      "Each line runs from its own lowest to its own highest value.",
    fewDays: (days: number) =>
      `Only ${daysText(days)} since your start date: the lines grow as days are logged.`,
  },
  myCharts: {
    title: "My charts",
    line: "Each chart keeps its own period.",
    newChart: "New chart",
    editChart: "Edit chart",
    none: "No chart yet",
    invitation:
      "Choose your series once and find the chart here every time. Start with one of these, or make your own.",
    readyMade: "Ready-made charts",
    readyMadeCharts: {
      sleep: {
        title: "Sleep",
        description:
          "One bar per night with deep, light and REM sleep and the time awake, over 30 days.",
      },
      weight: {
        title: "Weight",
        description: "A line since your start date.",
      },
    },
    add: "Add",
    addChart: (title: string) => `Add ${title}`,
    added: (title: string) => `${title} added.`,
    deleted: (title: string) => `${title} deleted.`,
    addFailed: (title: string) => `“${title}” was not added. Try again.`,
    moveFailed: (title: string) => `“${title}” was not moved. Try again.`,
    deleteFailed: (title: string) => `“${title}” was not deleted. Try again.`,
    saveFailed: "The chart was not saved. Try again.",
    place: (title: string, position: number, count: number) =>
      `${title}, chart ${String(position)} of ${String(count)}.`,
    actionsOf: (title: string) => `Actions of ${title}`,
    moveUp: (title: string) => `Move ${title} up`,
    moveDown: (title: string) => `Move ${title} down`,
    edit: (title: string) => `Edit ${title}`,
    delete: (title: string) => `Delete ${title}`,
    deleteQuestion: (title: string) => `Delete “${title}”?`,
    confirmDelete: "Delete",
    seriesOf: (title: string) => `Series of ${title}`,
    averagedNote: "7-day averages: a gap means fewer than 4 values.",
    ownScaleNote: "Each line has its own scale.",
    dailyLegend: "The legend gives the daily values.",
    barNotes: {
      day: "One bar per day: a day without a value has no bar.",
      week: "One bar per week: the daily average.",
      month: "One bar per month: the daily average.",
    },
    leftOut: (nights: number) =>
      nights === 1
        ? "1 night with a missing value is left out."
        : `${String(nights)} nights with a missing value are left out.`,
    noCompleteNight: "No night with every value in this period",
    total: "Total",
    totalWithTimeAwake: "Total, awake included",
  },
  editor: {
    chartTitle: "Title",
    type: "Type",
    series: "Series",
    types: {
      lines: "Lines",
      area: "Area",
      bars: "Bars",
      stackedBars: "Stacked bars",
    },
    hints: {
      lines:
        "Up to 4 series of any kind. Different units each get their own scale.",
      area: "1 or 2 series of the same unit, filled from zero.",
      bars: "Up to 4 series of the same unit, side by side, from zero.",
      stackedBars:
        "2 to 4 parts that add up to one whole: the sleep phases, or sleep and time awake.",
    },
    farFromZero: "Never near zero: use Lines",
    otherUnit: "Another unit: use Lines",
    notAPart: "Not part of a whole: use Lines or Bars",
    countedTwice: "Already counted in Sleep duration",
    holdsThePhases: "Already holds the phases",
    mostSeries: (most: number) => `${String(most)} series at most`,
    fewestSeries: (fewest: number) =>
      `Choose at least ${String(fewest)} series.`,
    misfits: (type: string, series: string) =>
      `${type} can't show ${series} here. Untick or change the type.`,
    titleMissing: "Give the chart a title.",
  },
  habits: {
    anyAlcoholicDrink: "Any alcoholic drink",
    severalAlcoholicDrinks: "3 or more alcoholic drinks",
    severalCoffees: "2 or more coffees",
    manySteps: "10,000 steps or more",
    run: "A run",
    gymSession: "A gym session",
    outing: "An outing",
    englishTime: "English time",
    pagesRead: "Pages read",
    shortNight: "A night under 6 hours",
  },
  readings: {
    uncertain: "Uncertain",
    unchanged: "Unchanged",
    verdicts: { better: "Better", worse: "Worse", changed: "Changed" },
    difference: "Difference",
    seriesHeading: "Series",
    needs: (groups: readonly NeededDays[]) =>
      `Needs ${groups
        .map(
          ({ days, place }, index) =>
            `${index === 0 ? moreDaysText(days) : String(days)}${NEEDED_PLACES[place]}`,
        )
        .join(" and ")}`,
    needsValues: (days: number) => `Needs ${String(days)} days with a value`,
    intervalNote:
      "The range under a difference is its 90 % interval. When it crosses zero, the line reads Uncertain. Even so, about one line in ten can look clear by chance.",
    adjustedIntervalNote:
      "The range under a difference is its 95 % interval. A line reads Uncertain when its range crosses zero, or when chance alone could give it among all the lines shown together.",
    adjustedDifferenceNote:
      "Differences leave out the slow trend and the weekday habit of each series; averages keep them.",
  },
  drivers: {
    question: "What goes with a better or worse",
    title: "Habits compared",
    measure: "Measure",
    habit: "Habit",
    after: "After it",
    without: "Without it",
    skipped: (measure: string, habits: readonly string[]) =>
      `Not compared, as measured together with ${measure}: ${habits.join(", ")}.`,
    note: (days: number) =>
      `A habit is compared with the night and the day that follow it, from ${String(days)} days on each side.`,
  },
  bestDays: {
    question: "What is different on my best days for",
    title: "Best days against worst days",
    goodDay: "Good day",
    best: "Best days",
    worst: "Worst days",
    atLeast: (measure: string, limit: string) =>
      `${measure.toLowerCase()} ${limit} or more`,
    atMost: (measure: string, limit: string) =>
      `${measure.toLowerCase()} ${limit} or less`,
    heading: (group: string, limit: string) => `${group}, ${limit}`,
    counts: (
      best: string,
      bestDays: number,
      worst: string,
      worstDays: number,
    ) =>
      `Best days: ${best}, ${daysText(bestDays)}. Worst days: ${worst}, ${daysText(worstDays)}.`,
    together: "Measured together with the sleep score",
    note: "Best and worst days are the top and the bottom quarter, as near as days with the same value allow. Habits are those of the day before.",
  },
  aftermath: {
    question: "What the days look like after",
    title: "Day by day after the trigger",
    trigger: "Trigger",
    outcome: "Outcome",
    grid: "Grid",
    addOutcome: "Add outcome",
    dayColumns: ["Trigger day", "Next day", "Day after", "Third day"],
    baseline: (average: string, days: number) =>
      `Baseline ${average}, ${daysText(days)}`,
    triggerDays: (days: number) => `Trigger found on ${daysText(days)}.`,
    measuredTogether: (habit: string) =>
      `Not compared: measured together with "${habit}".`,
    note: "Each difference is against baseline days: no trigger on the day nor on the three days before. Days count from the last trigger. The color fades with the size of the difference.",
  },
  progress: {
    question: "What has changed since I started",
    title: "First days against last days",
    change: "Change",
    first: "First 14 days",
    last: "Last 14 days",
    note: (windowDays: number, values: number) =>
      `The first ${String(windowDays)} days against the last ${String(windowDays)}, from ${String(values)} values on each side.`,
  },
};
