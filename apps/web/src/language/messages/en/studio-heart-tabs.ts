const plural = (count: number, one: string, several: string): string =>
  `${String(count)} ${count === 1 ? one : several}`;

const days = (count: number): string => plural(count, "day", "days");

const weeks = (count: number): string => plural(count, "week", "weeks");

const mornings = (count: number): string =>
  plural(count, "morning", "mornings");

export const studioHeartTabs = {
  title: "Heart",
  tabList: "Heart sections",
  loadFailed: "Couldn't load the heart data",
  noData: "No Garmin data yet. Sync Garmin to import it.",
  tabs: {
    resting: "Resting",
    stress: "Stress",
    bodyBattery: "Body Battery",
  },
  tabUnits: {
    bpm: "bpm",
    yesterday: "yesterday",
    lowYesterday: (low: number) => `low ${String(low)} yesterday`,
    high: "high today",
  },
  matrix: {
    everyDay: "Every day",
    everyDaySince: (day: string) => `Every day since ${day}`,
    notRecorded: "Not recorded yet",
    noDays: "No day to show yet",
    summary: (count: number, from: string, to: string) =>
      `${days(count)} recorded from ${from} to ${to}.`,
    infoLabel: "Levels of the days",
  },
  versusAverage: "vs 30-day average",
  noAverage: "No 30-day average yet",
  average: "30-day average",
  weekValue: (value: string, count: number, current: boolean) =>
    `${value} · ${days(count)}${current ? " · in progress" : ""}`,
  resting: {
    latest: "Latest",
    on: (day: string) => `On ${day}`,
    info: "Resting heart rate",
    infoText:
      "Garmin's resting heart rate of each day. A lower value than your usual one is shown as better.",
    noLatest: "No resting heart rate recorded",
    noValue: "No resting heart rate",
    days: "90 days",
    lineInfo: "90 days",
    lineText:
      "Each point is a day. The dashed line is the average of the 7 days ending on each day.",
    lineSummary: (count: number, average: string) =>
      `${days(count)} recorded, ${average} on average.`,
    noLine: "No resting heart rate in these 90 days",
    dayValue: (value: string, average: string | null) =>
      average === null ? value : `${value} · 7-day average ${average}`,
    lowest: "Lowest, 90 days",
    trend: "Trend",
    trendNote: "vs the first 30 of the 90 days",
    trendInfo: "Trend",
    trendText:
      "The 30-day average against the average of the first 30 of the latest 90 days. Lower is shown as better.",
    noTrend: "Not enough days yet",
    matrixKey: {
      label: "Resting heart rate of a day",
      atMost: (value: string) => `${value} or less`,
      between: (low: string, high: string) => `${low} to ${high}`,
      above: (value: string) => `Above ${value}`,
    },
    matrixText:
      "The levels are the quarters of your own values over the latest 90 days; lower is brighter.",
    weekly: "Weekly average, 8 weeks",
    weeklyInfo: "Weekly average",
    weeklyText:
      "The average resting heart rate of each week from Monday to Sunday. The current week is the brightest.",
    weeklySummary: (count: number) =>
      `${weeks(count)} with a resting heart rate.`,
    noWeekly: "No resting heart rate in these weeks",
  },
  stress: {
    yesterday: "Yesterday",
    ofHundred: "of 100",
    info: "Stress levels",
    infoText:
      "Garmin's average stress of the day, from 0 to 100, in four levels: Rest 0 to 25, Low 26 to 50, Medium 51 to 75, High 76 to 100. Today is left out until it is over.",
    levels: {
      rest: "Rest",
      low: "Low",
      medium: "Medium",
      high: "High",
    },
    levelReading: (level: string, from: number, to: number) =>
      `${level} level, ${String(from)} to ${String(to)}`,
    below: "below",
    above: "above",
    at: "at",
    yourAverage: "your 30-day average",
    noYesterday: "No stress recorded yesterday",
    leftOutToday: "Counted once the day is over",
    noValue: "No stress recorded",
    perWeek: "Days per level, 12 weeks",
    perWeekInfo: "Days per level",
    perWeekText:
      "Each column is a week from Monday to Sunday, split into the days of each level, Rest brightest. The current week counts the days up to yesterday and is outlined while it is in progress.",
    perWeekSummary: (count: number) =>
      `${days(count)} with stress in these 12 weeks.`,
    stackValue: (counts: string) => counts,
    levelCount: (level: string, count: number) => `${level} ${String(count)}`,
    noWeeks: "No stress in these weeks",
    calm: "Calm days",
    calmNote: "Rest level",
    ofDays: (count: number) => `of ${String(count)}`,
    highest: "Highest day",
    noFigure: "No stress in these 30 days",
    matrixKey: {
      label: "Stress of a day",
      atMost: (value: number) => `${String(value)} or less`,
      between: (low: number, high: number) =>
        `${String(low)} to ${String(high)}`,
      above: (value: number) => `Above ${String(value)}`,
    },
    dayValue: (value: number, level: string) => `${String(value)} · ${level}`,
    weekdays: "Weekdays and weekends",
    weekdaysInfo: "Weekdays and weekends",
    weekdaysText:
      "The average stress from Monday to Friday and on Saturday and Sunday, over the 12 weeks before today. The calmer one is the brightest.",
    weekdaysLabel: "Weekdays",
    weekendsLabel: "Weekends",
    weekdaysSummary: (weekdays: string, weekends: string) =>
      `On average ${weekdays} on weekdays and ${weekends} on weekends.`,
    daysNote: (count: number) => days(count),
    noWeekdays: "No stress in these 12 weeks",
  },
  bodyBattery: {
    todayHigh: "Today's high",
    info: "Body Battery",
    infoText:
      "Garmin's Body Battery, from 0 to 100: the highest and the lowest of each day.",
    charge: (high: number) => `Today's high, ${String(high)} of 100`,
    yesterday: (high: number, low: number) =>
      `Yesterday from ${String(high)} down to ${String(low)}`,
    noYesterday: "No Body Battery yesterday",
    noToday: "No Body Battery today",
    noValue: "No Body Battery recorded",
    ranges: "Low and high, 30 days",
    rangesInfo: "Low and high",
    rangesText:
      "Each bar goes from the lowest to the highest Body Battery of a day. Days with a high of 90 or more are the brightest.",
    rangesSummary: (count: number, low: string, high: string) =>
      `${days(count)} recorded, from ${low} to ${high} on an average day.`,
    noRanges: "No Body Battery in these 30 days",
    rangeValue: (low: number, high: number) =>
      `Low ${String(low)} · high ${String(high)}`,
    averageHigh: "Average high, 30 days",
    averageLow: "Average low, 30 days",
    full: "Fully charged",
    fullUnit: (count: number): string => (count === 1 ? "day" : "days"),
    fullNote: "high of 90 or more",
    matrixKey: {
      label: "Highest Body Battery of a day",
      below: (value: number) => `Under ${String(value)}`,
      between: (low: number, high: number) =>
        `${String(low)} to ${String(high)}`,
      atLeast: (value: number) => `${String(value)} or more`,
    },
    highValue: (high: number, low: number | null) =>
      low === null
        ? `High ${String(high)}`
        : `High ${String(high)} · low ${String(low)}`,
    afterRun: "After a run",
    afterRunInfo: "After a run",
    afterRunText:
      "The highest Body Battery of the day after a day with a run, against the other days, over the latest 90 days. It describes your days; it does not say that running causes it.",
    afterRunLabel: "Morning after a run",
    otherLabel: "Other mornings",
    mornings: (count: number) => mornings(count),
    afterRunSummary: (after: string, other: string) =>
      `On average a high of ${after} after a run and ${other} on other mornings.`,
    notEnough: "Not enough mornings yet",
  },
};
