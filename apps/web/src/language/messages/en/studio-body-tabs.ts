const plural = (count: number, one: string, several: string): string =>
  `${String(count)} ${count === 1 ? one : several}`;

const days = (count: number): string => plural(count, "day", "days");

const weeks = (count: number): string => plural(count, "week", "weeks");

const otherMornings = (count: number): string =>
  plural(count, "other morning", "other mornings");

const weighIns = (count: number): string =>
  plural(count, "weigh-in", "weigh-ins");

export const studioBodyTabs = {
  title: "Body",
  tabList: "Body sections",
  loadFailed: "Couldn't load the weights",
  editGoals: "Edit goals",
  noWeight: "No weight logged yet. Log one from Today.",
  tabs: {
    weight: "Weight",
    plan: "Plan",
    patterns: "Patterns",
  },
  tabUnits: {
    kg: "kg",
    toGo: "kg to go",
    afterDrinks: "kg after drinks",
    noPairs: "after drinks",
  },
  headlines: {
    on_track: "On track",
    faster_than_planned: "Faster than planned",
    catching_up: "Catching up",
    slowing_down: "Slowing down",
    behind_plan: "Behind plan",
    not_enough_data: "Not enough data",
  },
  noPlan: "No weight plan",
  setGoals: "Set your goals",
  noPlanText: "Set a target weight and a date in your goals to follow a plan.",
  weeksLeft: (count: number) => `${weeks(count)} left`,
  datePassed: "Target date passed",
  strip: {
    latest: "Latest weight",
    in30Days: "in 30 days",
    noChange: "No trend 30 days ago",
    info: "Latest weight",
    infoText:
      "Your latest weigh-in. The change over 30 days is measured on the trend, the average of your weigh-ins over the 7 days ending each day.",
    lost: "Lost since the start",
    gained: "Gained since the start",
    from: (weight: string) => `from ${weight}`,
    toGo: "To go",
    target: (weight: string) => `target ${weight}`,
    noTarget: "No target",
    plan: "Plan",
  },
  chart: {
    periods: { "30D": "30 d", "90D": "90 d", "1Y": "1 y", All: "All" },
    periodNames: {
      "30D": "Last 30 days",
      "90D": "Last 90 days",
      "1Y": "Last 12 months",
      All: "Every weigh-in",
    },
    periodLabel: "Period",
    since: (month: string) => `Since ${month}`,
    last30: "Last 30 days",
    last90: "Last 90 days",
    lastYear: "Last 12 months",
    info: "Weight chart",
    infoText:
      "The line is your trend: the average of your weigh-ins over the 7 days ending each day. The hatched band is the plan corridor, the dotted line the target and the dashed line the projection at the current pace. Where the trend is above the corridor it turns red. A ring with a number marks the first day the trend went under that weight.",
    target: (weight: string, date: string | null) =>
      date === null ? `Target ${weight}` : `Target ${weight} · ${date}`,
    start: (weight: string) => `Start ${weight}`,
    arrival: (month: string) => `at this pace · ${month}`,
    freshStart: "Fresh start",
    notWeighed: "Not weighed",
    estimated: (weight: string) => `Estimated ${weight}`,
    trend: (weight: string) => `Trend ${weight}`,
    noTrend: "No trend",
    corridor: (range: string) => `Plan ${range}`,
    projection: (weight: string) => `Projection ${weight}`,
    milestone: (weight: string) => `Under ${weight} for the first time`,
    summary: (count: number, from: string, to: string) =>
      `${weighIns(count)} from ${from} to ${to}.`,
    noLine: "Log weights on a few days to see the trend",
  },
  plan: {
    journey: "Journey",
    journeyInfo: "Journey",
    journeyText:
      "The share of the way from your start weight to your target that is already behind you, from your latest weigh-in.",
    lostOfTotal: (lost: string, total: string) => `${lost} of ${total}`,
    noJourney: "No journey yet",
    pace: "Pace, kg per week",
    paceInfo: "Pace",
    paceText:
      "The current pace is the slope of your weigh-ins over the latest 4 weeks. The needed pace is what reaches the target on its date from today.",
    current: "Current pace, 4 weeks",
    paceSummary: (current: string, needed: string) =>
      `Current pace ${current}, needed pace ${needed}.`,
    needed: "Needed pace",
    faster: (by: string) => `Faster than needed by ${by} a week`,
    slower: (by: string) => `Slower than needed by ${by} a week`,
    asNeeded: "At the needed pace",
    notEnough: "Not enough weights",
    toGo: "To go",
    targetDate: "Target date",
    atThisPace: "At this pace",
    notAtThisPace: "Not at this pace",
    noTarget: "No target",
    weekly: "Trend per week, last 14 weeks",
    weeklyShown: (count: number) => `Trend per week, last ${weeks(count)}`,
    weeklyInfo: "Trend per week",
    weeklyText:
      "The change of the trend over each week, from the end of the week before. Weeks at the needed pace or faster are in the Body color.",
    weekValue: (change: string, current: boolean) =>
      current ? `${change} · in progress` : change,
    noWeek: "No trend this week",
    weeklySummary: (count: number) =>
      `${weeks(count)} with a change of the trend, out of the latest 14.`,
    noWeekly: "Not enough weigh-ins for weekly changes yet",
    timeline: "Timeline",
    start: "Start",
    today: "Today",
    target: "Target",
  },
  patterns: {
    afterDrinks: "After a drinking day",
    afterInfo: "After a drinking day",
    afterText:
      "The average change from one morning to the next, after a day with at least one alcoholic drink, against the other mornings. Only weigh-ins on two days in a row count, over the latest 12 months. This describes your data; it does not say why.",
    nextMorning: "the next morning, on average",
    others: (change: string) => `other mornings ${change}`,
    notEnough: "Not enough mornings yet",
    weekdays: "Each weekday against your trend, 12 weeks",
    weekdaysInfo: "Each weekday",
    weekdaysText:
      "Your weight on each weekday minus your trend on that day, averaged over the latest 12 weeks. Days lighter than the trend are in the Body color.",
    weekdayValue: (change: string, count: number) =>
      `${change} against the trend · ${weighIns(count)}`,
    noWeekday: "No weigh-in on this day",
    weekdaysSummary: (count: number) =>
      `${plural(count, "weekday", "weekdays")} with a weigh-in in the latest 12 weeks.`,
    noWeekdays: "Not enough weigh-ins in the latest 12 weeks",
    lightest: "Lightest day",
    heaviest: "Heaviest day",
    versusTrend: (change: string) => `${change} against the trend`,
    apart: (difference: string) => `${difference} between them`,
    longestRun: "Longest run, 12 months",
    runUnit: (count: number): string => (count === 1 ? "day" : "days"),
    noRun: "No weigh-in in 12 months",
    matrix: {
      everyDay: "Every weigh-in",
      everyDaySince: (day: string) => `Every weigh-in since ${day}`,
      notRecorded: "Before your first weigh-in",
      noValue: "Not weighed",
      noDays: "No day to show yet",
      summary: (count: number, from: string, to: string) =>
        `${days(count)} weighed from ${from} to ${to}.`,
      legendLabel: "Weigh-ins",
      weighed: "Weighed",
      afterDrinks: "Weighed after a drinking day",
      afterDrinksDetail: "After a drinking day",
      infoLabel: "Weigh-ins",
      note: "A darker square is a weigh-in the morning after a drinking day.",
    },
    thisMonth: "Weighed this month",
    ofDays: (count: number) => `of ${days(count)}`,
    pairs: "Morning pairs",
    pairsNote: (after: number, other: number) =>
      `${String(after)} after drinks · ${otherMornings(other)}`,
  },
};
