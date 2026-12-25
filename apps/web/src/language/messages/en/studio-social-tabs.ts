const plural = (count: number, one: string, several: string): string =>
  `${String(count)} ${count === 1 ? one : several}`;

const outings = (count: number): string => plural(count, "outing", "outings");

const weeks = (count: number): string => plural(count, "week", "weeks");

const days = (count: number): string => plural(count, "day", "days");

const nights = (count: number): string => plural(count, "night", "nights");

const people = (count: number): string => plural(count, "person", "people");

const leftOut = (count: number): string =>
  count === 0
    ? ""
    : ` ${count === 1 ? "1 outing has" : `${String(count)} outings have`} no end time and ${count === 1 ? "is" : "are"} left out.`;

export const studioSocialTabs = {
  title: "Social",
  tabList: "Social sections",
  loadFailed: "Couldn't load Social",
  logOuting: "Log an outing",
  tabs: {
    outings: "Outings",
    people: "People",
    evenings: "Evenings",
    score: "Score",
  },
  tabUnits: {
    ofGoal: (goal: number) => `of ${String(goal)} this week`,
    seen: "seen · 30 d",
    home: "avg home · 30 d",
    ofMaximum: (maximum: number) => `of ${String(maximum)}`,
  },
  person: {
    seen: (name: string, count: number, lastSeen: string) =>
      `${name} · ${outings(count)} · last seen ${lastSeen}`,
    others: (count: number) => `${String(count)} more`,
    othersNamed: (names: string) => `Also seen: ${names}`,
  },
  outings: {
    thisWeek: "This week",
    ofGoal: (goal: number) => `of ${String(goal)}`,
    segments: (count: number, goal: number) =>
      `${outings(count)} this week, goal ${String(goal)}`,
    run: (count: number) =>
      count === 0
        ? "No week at the goal in a row yet"
        : `${weeks(count)} in a row at the goal`,
    runInfo: "Run of weeks",
    runText:
      "Weeks from Monday to Sunday that reached the weekly goal, one after another. The current week counts once it reaches the goal.",
    everyDay: "Every day",
    everyDaySince: (day: string) => `Every day since ${day}`,
    matrixInfo: "Levels of the days",
    matrixKey: {
      label: "Outings of a day",
      none: "No outing",
      one: "One outing",
      more: "Two or more, with their number",
    },
    noOuting: "No outing",
    dayOutings: (count: number) => outings(count),
    matrixSummary: (count: number, from: string, to: string, total: number) =>
      `${days(count)} from ${from} to ${to}, ${outings(total)}`,
    thisMonth: "This month",
    outingsUnit: (count: number): string =>
      count === 1 ? "outing" : "outings",
    versusMonth: (difference: string, month: string, count: number) =>
      `${difference} vs the first ${days(count)} of ${month}`,
    notCounted: (month: string) => `${month} not fully logged`,
    perWeek: (count: number) => `A week · last ${weeks(count)}`,
    average: "avg",
    noAverage: "No complete week yet",
    busiest: "Busiest day · 12 weeks",
    busiestShare: (share: string) => `${share} of outings`,
    noBusiest: "No outing in 12 weeks",
    perWeekTitle: "Outings per week",
    perWeekSummary: (count: number, total: number) =>
      `${weeks(count)}, ${outings(total)}`,
    perWeekInfo: "About the weeks",
    perWeekText: (goal: number) =>
      `The dashed line is the goal of ${outings(goal)} a week. Weeks at the goal are the brightest, an empty week is an outline and the current week, still in progress, has a dashed ring.`,
    week: (label: string) => label,
    weekValue: (count: number, goal: number, current: boolean) =>
      `${outings(count)}${count >= goal ? " · goal reached" : ""}${current ? " · in progress" : ""}`,
    latest: "Latest outings",
    noLatest: "No outing yet",
    withNobody: "Nobody named",
  },
  people: {
    seenTitle: "Seen in 30 days",
    peopleUnit: (count: number): string => (count === 1 ? "person" : "people"),
    newPeople: (count: number) =>
      count === 0
        ? "Nobody seen for the first time"
        : `${people(count)} seen for the first time`,
    noPeople: "Nobody named in 30 days",
    bubblesTitle: "Who you see most · 30 days",
    bubblesSummary: (count: number) => `${people(count)}, most seen first`,
    bubblesInfo: "About the circles",
    bubblesText:
      "One circle a person, its area in proportion to the outings of the last 30 days.",
    mostSeenTitle: "Most seen · 30 days",
    quietTitle: "Not seen for a while",
    quietInfo: "Who is listed",
    quietText:
      "People seen on at least two outings, but not in the last 14 days, the most seen first. Past 30 days the bar turns to the warning color.",
    daysAgo: (count: number) => `${days(count)} ago`,
    quietSeen: (name: string, count: number, lastSeen: string) =>
      `${name} · ${outings(count)} in all · last seen ${lastSeen}`,
    noQuiet: "Everyone was seen lately",
    mostSeen: "Most seen · 30 days",
    mostSeenNote: (count: number) => `${outings(count)} in 30 days`,
    group: "Average group · 30 days",
    groupUnit: "people",
    noGroup: "No outing in 30 days",
  },
  evenings: {
    homeTitle: "Average time home · 30 days",
    homeInfo: "About the average",
    homeText: (count: number) =>
      `The average of the end times of the last 30 days, taken around midnight.${leftOut(count)}`,
    averageOut: (duration: string) => `Out for ${duration} on average`,
    latest: (time: string, day: string) => `Latest return ${time}, ${day}`,
    noHome: "No end time in 30 days",
    rangesTitle: "Evening by evening · 3 weeks",
    rangesInfo: "About the evenings",
    rangesText: (count: number) =>
      `One row an outing, from its start to its end on a 17:00 to 06:00 axis, the latest first. Evenings ending after 01:00 are the brightest.${leftOut(count)}`,
    rangesSummary: (count: number) => outings(count),
    range: (from: string, to: string) => `${from} → ${to}`,
    noRanges: "No timed outing in 3 weeks",
    sleepTitle: "Sleep after an outing · 90 days",
    sleepInfo: "About the nights",
    sleepText: (after: number, other: number) =>
      `The average sleep score of the night after a day with an outing, beside the other nights after a logged day. ${nights(after)} after an outing, ${nights(other)} otherwise. Days not logged are left out.`,
    afterOuting: "After an outing",
    otherNights: "Other nights",
    scoreUnit: "score",
    nightsCount: (count: number) => nights(count),
    sleepDifference: (difference: string) =>
      `${difference} points after an outing`,
    sameSleep: "The same score after an outing",
    notEnough: "Not enough nights yet",
    weekdaysTitle: "When you go out · 12 weeks",
    weekdaysSummary: (total: number) => outings(total),
    weekdayValue: (count: number) => outings(count),
    longest: "Longest evening · 90 days",
    longestInfo: "About the longest evening",
    longestText: (count: number) =>
      `The longest outing of the last 90 days, from its start to its end.${leftOut(count)}`,
    noLongest: "No end time in 90 days",
    drinks: "Drinks on outing days · 90 days",
    drinksUnit: "avg",
    drinksOther: (value: string) => `vs ${value} on other days`,
    drinksInfo: (outing: number, other: number) =>
      `Alcoholic drinks of the logged days: ${days(outing)} with an outing, ${days(other)} without.`,
    noDrinks: "No logged day in 90 days",
  },
  score: {
    pillarTitle: "Social pillar",
    ofMaximum: (maximum: number) => `of ${String(maximum)}`,
    meter: (points: number, maximum: number) =>
      `${String(points)} of ${String(maximum)} points`,
    change: (change: string) => `${change} in 30 days`,
    perWeekTitle: "Points per week",
    perWeekSummary: (count: number) => weeks(count),
    perWeekInfo: "About the points",
    perWeekText:
      "The Social points of each week, on its Sunday or today. Weeks whose outings reached the weekly goal are the brightest; the current week, still in progress, has a dashed ring.",
    points: (points: number, reached: boolean, current: boolean) =>
      `${String(points)} points${reached ? " · goal reached" : ""}${current ? " · in progress" : ""}`,
    noWeeks: "No week scored yet",
    weeksAtGoal: "Weeks at goal · last 12",
    weeksOf: (count: number) => `of ${String(count)}`,
    share: "Share of your score",
    shareOf: (total: number) => `of ${String(total)} points`,
    noShare: "No points yet",
  },
};
