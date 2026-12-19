import type { Sentence, SentencePart } from "../../sentence";

export interface NightFacts {
  readonly asleep: string | null;
  readonly start: string | null;
  readonly end: string | null;
  readonly score: number | null;
  readonly bestIn: number | null;
}

function scorePill(score: number): SentencePart {
  return { pill: `${String(score)} of 100`, tone: "green" };
}

function nightParts(
  { asleep, start, end, score, bestIn }: NightFacts,
  opening: string,
  slept: string,
  scored: string,
): Sentence {
  const times: readonly SentencePart[] =
    start === null || end === null
      ? []
      : [
          " from ",
          { pill: start, tone: "neutral" },
          " to ",
          { pill: end, tone: "neutral" },
        ];
  const best =
    bestIn === null ? "." : `, your best night in ${String(bestIn)}.`;
  if (asleep === null) {
    return score === null
      ? [`${opening}${slept}`, "an unknown time", ...times, "."]
      : [`${opening}${scored}`, scorePill(score), best];
  }
  return [
    `${opening}${slept}`,
    { pill: asleep, tone: "coral", sign: "night" },
    ...times,
    ...(score === null
      ? [". This night has no score."]
      : [" and scored ", scorePill(score), best]),
  ];
}

export const studioSleep = {
  title: "Sleep",
  loadFailed: "Couldn't load the sleep data",
  noData: "No Garmin data yet. Sync Garmin to import it.",
  views: {
    lastNight: "Last night",
    allNights: "All nights",
    deep: "Deep",
    rem: "REM",
    light: "Light",
    awake: "Awake",
    week: "7 nights",
    month: "30 nights",
  },
  sections: {
    stages: "Stages",
    averages: "Averages",
  },
  nightOf: (from: string, to: string) => `Night of ${from} to ${to}`,
  nightsTo: (nights: number, day: string) =>
    `${String(nights)} nights to ${day}`,
  goToNight: "Go to a night",
  chooseNight: "Night to show",
  listNote: "The number beside each night is its sleep score, out of 100.",
  strip: {
    label: "Choose a night",
    scored: (day: string, score: number) =>
      `Night to ${day}: score ${String(score)}`,
    noScore: (day: string) => `Night to ${day}: no score`,
    notRecorded: (day: string) => `Night to ${day}: not recorded`,
  },
  sentences: {
    lastNight: (night: NightFacts): Sentence =>
      nightParts(night, "You ", "slept ", "scored "),
    pastNight: (day: string, night: NightFacts): Sentence =>
      nightParts(night, `On the night to ${day}, you `, "slept ", "scored "),
    notRecordedYet: (latest: string | null): Sentence =>
      latest === null
        ? ["Last night is not recorded yet."]
        : [
            "Last night is not recorded yet. Your latest night is ",
            { pill: latest, tone: "neutral", sign: "night" },
            ".",
          ],
    notRecorded: (day: string): Sentence => [
      `No sleep is recorded for the night to ${day}.`,
    ],
  },
  stages: {
    legend: "Sleep stages",
    deep: "Deep",
    rem: "REM",
    light: "Light",
    awake: "Awake",
    inText: {
      deep: "deep",
      rem: "REM",
      light: "light",
      awake: "awake",
    },
  },
  nights: {
    title: "Night by night",
    night: "Night",
    score: "Score",
    asleep: "Asleep",
    lastNight: "Last night",
    noScore: "No score",
    notRecorded: "No sleep recorded",
    noTimes: "Times not recorded",
    times: (start: string, end: string) => `${start} to ${end}`,
    scoreOf: (score: number) => `score ${String(score)}`,
    note: "Each bar runs from bedtime to wake-up. Inside it the minutes are grouped by stage: the order of the stages during the night is not recorded.",
    summary: (period: string, average: string, over: string) =>
      `${period}: on average ${average} of sleep a night ${over}, split into deep, REM, light and awake time.`,
    noDuration: (period: string) => `${period}: no sleep duration.`,
  },
  period: (nights: number, from: string, to: string) =>
    `${String(nights)} nights from ${from} to ${to}`,
  ring: {
    title: "Sleep score",
    reading: (score: number) => `Sleep score: ${String(score)} of 100`,
    noScore: "No score for this night",
    above: (points: number, average: number, nights: number) =>
      `${String(points)} above your ${String(nights)}-night average of ${String(average)}.`,
    below: (points: number, average: number, nights: number) =>
      `${String(points)} below your ${String(nights)}-night average of ${String(average)}.`,
    same: (average: number, nights: number) =>
      `The same as your ${String(nights)}-night average of ${String(average)}.`,
    best: (score: number, day: string, nights: number) =>
      `Your best in ${String(nights)} nights is ${String(score)}, on ${day}.`,
  },
  facts: {
    thatNight: "That night",
    sevenNightAverage: "7-night average",
    average: (nights: number) => `${String(nights)}-night average`,
    averageScore: "Average score",
    nightsScored: "Nights with a score",
    scored: (scored: number, nights: number) =>
      `${String(scored)} of ${String(nights)}`,
    averageSleep: "Average sleep",
    longest: "Longest",
    shortest: "Shortest",
  },
  scores: {
    title: (nights: number) => `Score, ${String(nights)} nights`,
    summary: (period: string, average: number, over: string) =>
      `${period}: an average score of ${String(average)} ${over}.`,
    none: (period: string) => `${period}: no sleep score.`,
    lastNight: (score: number) => `Last night ${String(score)}.`,
  },
  stageChart: {
    title: (stage: string) => `${stage} sleep per night`,
    awake: "Time awake per night",
    summary: (period: string, average: string) =>
      `${period}: on average ${average} a night.`,
  },
};
