const nights = (count: number): string =>
  `${String(count)} ${count === 1 ? "night" : "nights"}`;

export type Comparison = "above" | "below" | "same";

export const studioSleepTabs = {
  tabList: "Sleep sections",
  tabs: {
    "last-night": "Last night",
    duration: "Duration",
    stages: "Stages",
    schedule: "Schedule",
  },
  tabUnits: {
    average: (count: number) => `avg ${nights(count)}`,
    deep: "deep last night",
    asleep: "asleep",
  },
  noNight: "No night recorded",
  notRecorded: "Not recorded",
  noScore: "No score",
  noTimes: "Times not recorded",
  inNights: (count: number) => `in ${nights(count)}`,
  nightsShort: (count: number) => `${String(count)} n`,
  average: (value: string, count: number) =>
    `Avg ${value} · ${String(count)} n`,
  bestIn: (count: number) => `Best in ${nights(count)}`,
  fewestIn: (count: number) => `Fewest in ${nights(count)}`,
  lastNight: {
    slept: "You slept",
    times: (from: string, to: string) => `${from} → ${to}`,
    score: (score: number) => `Score ${String(score)} of 100`,
    compared: (
      score: string,
      comparison: Comparison,
      points: number,
      count: number,
    ) =>
      comparison === "same"
        ? `${score} · the same as the ${String(count)}-night avg`
        : `${score} · ${String(points)} ${comparison} the ${String(count)}-night avg`,
    stagesOfLastNight: "Last night",
    stagesOfThatNight: "That night",
    dial: {
      label: (from: string, to: string, duration: string) =>
        `24-hour dial: asleep ${from}, up ${to}, ${duration}`,
      withoutTimes: (duration: string) =>
        `24-hour dial: times not recorded, ${duration}`,
      notRecorded: "24-hour dial: night not recorded",
      hover: (from: string, to: string) => `Asleep ${from} · up ${to}`,
      score: "Score",
      versus: (gap: string, comparison: Comparison, count: number) =>
        comparison === "same"
          ? `Same as the ${String(count)}-night avg`
          : `${gap} vs ${String(count)}-night avg`,
    },
    compare: {
      label: "Compare the stages with",
      periods: {
        previous: { short: "Prev", name: "Previous night" },
        week: { short: "7 n", name: "7-night average" },
        month: { short: "30 n", name: "30-night average" },
      },
      lastNight: "last",
      thatNight: "that night",
      same: "=",
      periodNights: (count: number) => `${String(count)} n`,
      reading: (
        period: string,
        share: string,
        duration: string | null,
        night: string,
        nightShare: string,
        nightDuration: string | null,
      ): readonly [string, string] => [
        `${period} ${share}${duration === null ? "" : ` (${duration})`}`,
        `→ ${night} ${nightShare}${nightDuration === null ? "" : ` (${nightDuration})`}`,
      ],
    },
    showNights: (count: number) => `Show ${nights(count)}`,
    scoreEveryNight: "Score every night",
    scoreAverage: (average: number, scored: number, count: number) =>
      `Avg ${String(average)} · ${String(scored)} of ${String(count)} n`,
    best: (score: number) => `Best ${String(score)}`,
    shortAverage: (average: number | null, scored: number, count: number) =>
      average === null
        ? `${nights(count)}: no score`
        : `${nights(count)}: avg ${String(average)}, ${String(scored)} of ${String(count)} scored`,
    bestNight: (count: number) => `Best in ${nights(count)}`,
    scoreOf: (score: number) => `Score ${String(score)}`,
    header: {
      average: "avg",
      best: "best",
      nights: (count: number) => `${String(count)} n`,
      info: "Key of the squares",
    },
    key: {
      levels: {
        below: (value: number) => `Under ${String(value)}`,
        between: (from: number, to: number) =>
          `${String(from)} to ${String(to)}`,
        atLeast: (value: number) => `${String(value)} and over`,
      },
      markers: {
        star: "Public holiday or eve",
        sun: "Day off",
        people: "Outing",
        glass: "Alcoholic drinks",
      },
    },
    reasons: {
      publicDays: {
        "new-years-day": "New Year's Day",
        "easter-monday": "Easter Monday",
        "labour-day": "Labor Day",
        "ascension-day": "Ascension Day",
        "whit-monday": "Whit Monday",
        "national-day": "National Day",
        assumption: "Assumption",
        "all-saints-day": "All Saints' Day",
        "armistice-day": "Armistice Day",
        "christmas-eve": "Christmas Eve",
        "christmas-day": "Christmas",
        "new-years-eve": "New Year's Eve",
      },
      dayOff: "Day off",
      outings: (count: number) =>
        count === 1 ? "Outing" : `${String(count)} outings`,
      drinks: (count: number) =>
        `${String(count)} ${count === 1 ? "drink" : "drinks"}`,
    },
    hoursPerNight: "Hours per night",
    hoursAndScorePerNight: "Hours and score per night",
    hours: (figure: string) => `${figure} h`,
    barScore: (score: number) => `score ${String(score)}`,
    barNoScore: "no score",
    scorePerWeek: "Score per week",
    weekAverage: (score: number) => `avg score ${String(score)}`,
    weekNoScore: "No score",
  },
  duration: {
    average: (count: number) => `Average, ${nights(count)}`,
    noTarget: "No target",
    gap: (sign: string, duration: string) => `${sign}${duration} a night`,
    gapValue: (sign: string, duration: string) => `${sign}${duration}`,
    aNight: "a night",
    lastNights: (count: number) => `Last ${nights(count)}`,
    againstGoal: (count: number, goal: string) =>
      `Last ${nights(count)} against your ${goal} goal`,
    atGoal: "at goal",
    averageLabel: "Average",
    nightAverage: (count: number) => `${String(count)}-night average`,
    header: {
      longest: "longest",
    },
    spoken: {
      average: (duration: string, recorded: number, count: number) =>
        `Avg ${duration} · ${String(recorded)} of ${String(count)} n`,
      longest: (duration: string) => `Longest ${duration}`,
      week: (duration: string | null, recorded: number, count: number) =>
        duration === null
          ? `${nights(count)}: not recorded`
          : `${nights(count)}: avg ${duration}, ${String(recorded)} of ${String(count)} recorded`,
    },
    hourLevels: {
      below: (hours: number) => `Under ${String(hours)} h`,
      between: (from: number, to: number) =>
        `${String(from)} to ${String(to)} h`,
      atLeast: (hours: number) => `${String(hours)} h and over`,
    },
    everyNight: "Hours every night",
    longest: "Longest",
    shortest: "Shortest",
    missed: "Missed this week",
    underTarget: "under target",
    missedReading: (duration: string) =>
      `${duration} under the target this week`,
  },
  stages: {
    deepLastNight: "Deep sleep last night",
    deepThatNight: "Deep sleep that night",
    ofTheNight: (share: string) => `${share} of the night`,
    lastNights: (count: number) => `Stages, last ${nights(count)}`,
    deepEveryNight: "Deep sleep every night",
    deepPerNight: "Deep sleep per night",
    remPerNight: "REM per night",
    boxLead: (count: number) => `Last ${nights(count)}`,
    longest: (duration: string, day: string) => `Longest ${duration}, ${day}`,
    shortest: (duration: string, day: string) => `Shortest ${duration}, ${day}`,
    shareOfDeep: (share: string) => `deep ${share}`,
    deepShare: (share: string) => `deep · ${share}`,
    versusMonth: (difference: string, count: number) =>
      `${difference} vs ${String(count)} n`,
    rowBest: (count: number) => `best in ${nights(count)}`,
    ringLabel: (parts: readonly string[]) =>
      `Stages of the night: ${parts.join(", ")}`,
    arcPart: (stage: string, duration: string, share: string) =>
      `${stage} ${duration} (${share})`,
    lastNightsOf: (stage: string, count: number) =>
      `${stage}, last ${nights(count)}`,
  },
  schedule: {
    asleepLastNight: "Asleep last night",
    asleepThatNight: "Asleep that night",
    fromAverage: (duration: string, comparison: Comparison) =>
      comparison === "same"
        ? "At your average"
        : `${duration} ${comparison === "above" ? "after" : "before"} your average`,
    upAt: (time: string) => `Up at ${time}`,
    bedToWake: (count: number) => `Bed to wake, last ${nights(count)}`,
    asleep: "Asleep",
    after: (time: string) => `After ${time}`,
    range: (from: string, to: string) => `${from} to ${to}`,
    late: "late",
    averageAsleep: "Average asleep",
    averageUp: "Average up",
    regularity: "Regularity",
    spread: (minutes: string) => `± ${minutes}`,
    moreRegular: "more regular",
    lessRegular: "less regular",
    asRegular: "as regular",
    bedtimeEveryNight: "Bedtime every night",
    asleepPerNight: "Asleep per night",
    latePerWeek: "Late nights per week",
    lateNights: (count: number) =>
      `${String(count)} late ${count === 1 ? "night" : "nights"}`,
    noGoal: "No goal",
  },
  matrix: {
    lower: "Lower",
    higher: "Higher",
    shorter: "Shorter",
    longer: "Longer",
    earlier: "Earlier",
    later: "Later",
    summary: (period: string, recorded: number, notRecorded: number) =>
      `${period}: ${nights(recorded)} recorded${notRecorded === 0 ? "" : `, ${String(notRecorded)} not recorded`}.`,
  },
  summaries: {
    columns: (title: string, count: number) =>
      `${title}, the last ${nights(count)}.`,
    weeks: (title: string, count: number) =>
      `${title}, the last ${String(count)} ${count === 1 ? "week" : "weeks"}.`,
    nights: (count: number) => `The last ${nights(count)}, one row a night.`,
  },
};
