import type {
  CalendarDateText,
  GarminDay,
  GarminNight,
} from "@lifeos/contracts";
import { addDays, daysBetween, toLocalDate } from "../../../data";
import type { NightFacts, Sentence } from "../../../language";
import type { Wording } from "../../../style";
import type {
  Fact,
  NightBar,
  NightSpan,
  StageName,
  StripDay,
  ThinColumn,
} from "../../../ui";
import { averageOf, lastDays, presentValues } from "../garmin-view";
import type { PeriodAverage, SleepAverages } from "./recent-averages";

export const STAGES: readonly StageName[] = ["deep", "rem", "light", "awake"];
export const HIGHEST_SCORE = 100;
export const SHORT_NIGHTS = 7;

const NO_VALUE = "–";
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const LEAST_NIGHTS_FOR_A_BEST = 3;

export function stageSecondsOf(
  night: GarminNight,
  stage: StageName,
): number | null {
  switch (stage) {
    case "deep":
      return night.deepSeconds;
    case "rem":
      return night.remSeconds;
    case "light":
      return night.lightSeconds;
    case "awake":
      return night.awakeSeconds;
  }
}

export const scoreOf = (day: GarminDay): number | null =>
  day.sleep?.score ?? null;

const stageOf =
  (stage: StageName) =>
  (day: GarminDay): number | null =>
    day.sleep === null ? null : stageSecondsOf(day.sleep, stage);

function timeOf(localDateTime: string): string {
  return localDateTime.slice(11, 16);
}

function minutesFrom(day: CalendarDateText, localDateTime: string): number {
  const [hours = 0, minutes = 0] = timeOf(localDateTime).split(":").map(Number);
  return (
    daysBetween(day, localDateTime.slice(0, 10)) * MINUTES_PER_DAY +
    hours * MINUTES_PER_HOUR +
    minutes
  );
}

export function nightSpanOf({ date, sleep }: GarminDay): NightSpan | null {
  if (sleep?.startLocal == null || sleep.endLocal === null) {
    return null;
  }
  const from = minutesFrom(date, sleep.startLocal);
  const to = minutesFrom(date, sleep.endLocal);
  return to > from ? { from, to } : null;
}

function dayMonth(date: CalendarDateText, { formats }: Wording): string {
  return formats.formatDayMonth(toLocalDate(date));
}

export function periodOfNights(
  days: readonly GarminDay[],
  wording: Wording,
): string {
  const first = days[0];
  const last = days.at(-1);
  return first === undefined || last === undefined
    ? ""
    : wording.messages.studioSleep.period(
        days.length,
        dayMonth(first.date, wording),
        dayMonth(last.date, wording),
      );
}

function nightText(day: GarminDay, { formats, messages }: Wording): string {
  const words = messages.studioSleep;
  const night = day.sleep;
  if (night === null) {
    return words.nights.notRecorded;
  }
  const stages = STAGES.flatMap((stage) => {
    const seconds = stageSecondsOf(night, stage);
    return seconds === null
      ? []
      : [`${words.stages.inText[stage]} ${formats.formatDuration(seconds)}`];
  });
  const times =
    night.startLocal === null || night.endLocal === null
      ? []
      : [words.nights.times(timeOf(night.startLocal), timeOf(night.endLocal))];
  return [
    night.totalSeconds === null
      ? NO_VALUE
      : formats.formatDuration(night.totalSeconds),
    ...(stages.length === 0 ? [] : [stages.join(", ")]),
    ...times,
    night.score === null
      ? words.nights.noScore
      : words.nights.scoreOf(night.score),
  ].join(" · ");
}

export function nightBarsOf(
  days: readonly GarminDay[],
  current: CalendarDateText,
  today: CalendarDateText,
  wording: Wording,
): readonly NightBar[] {
  const { formats, messages } = wording;
  const words = messages.studioSleep.nights;
  return [...days].reverse().map((day) => {
    const night = day.sleep;
    const name = formats.formatDate(toLocalDate(day.date));
    return {
      key: day.date,
      name: day.date === today ? words.lastNight : name,
      title: name,
      score: night?.score == null ? NO_VALUE : String(night.score),
      asleep:
        night?.totalSeconds == null
          ? NO_VALUE
          : formats.formatDuration(night.totalSeconds),
      span: nightSpanOf(day),
      withoutSpan: night === null ? words.notRecorded : words.noTimes,
      stages:
        night === null
          ? []
          : STAGES.flatMap((stage) => {
              const seconds = stageSecondsOf(night, stage);
              return seconds === null ? [] : [{ stage, seconds }];
            }),
      valueText: nightText(day, wording),
      current: day.date === current,
    };
  });
}

export function nightsSummary(
  days: readonly GarminDay[],
  asleep: PeriodAverage | null,
  wording: Wording,
): string {
  const { studioSleep, studioWindow } = wording.messages;
  const period = periodOfNights(days, wording);
  return asleep === null
    ? studioSleep.nights.noDuration(period)
    : studioSleep.nights.summary(
        period,
        wording.formats.formatDuration(asleep.value),
        studioWindow.over.nights(asleep.periods),
      );
}

export function nightsAround(
  days: readonly GarminDay[],
  chosen: CalendarDateText,
  count: number,
): readonly GarminDay[] {
  const recent = lastDays(days, count);
  return recent.some(({ date }) => date === chosen)
    ? recent
    : lastDays(
        days.filter(({ date }) => date <= chosen),
        count,
      );
}

interface ThinChart {
  readonly columns: readonly ThinColumn[];
  readonly summary: string;
  readonly firstLabel: string;
  readonly lastLabel: string;
}

function thinColumnsOf(
  days: readonly GarminDay[],
  current: CalendarDateText | undefined,
  valueOf: (day: GarminDay) => number | null,
  textOf: (value: number) => string,
  wording: Wording,
): Omit<ThinChart, "summary"> {
  const { formats, messages } = wording;
  const words = messages.studioSleep.nights;
  const first = days[0];
  const last = days.at(-1);
  return {
    columns: days.map((day) => {
      const value = valueOf(day);
      return {
        key: day.date,
        title: formats.formatDate(toLocalDate(day.date)),
        value,
        valueText:
          value !== null
            ? textOf(value)
            : day.sleep === null
              ? words.notRecorded
              : NO_VALUE,
        highlighted: day.date === current,
      };
    }),
    firstLabel: first === undefined ? "" : dayMonth(first.date, wording),
    lastLabel: last === undefined ? "" : dayMonth(last.date, wording),
  };
}

export function scoreChartOf(
  days: readonly GarminDay[],
  current: CalendarDateText | undefined,
  average: PeriodAverage | null,
  wording: Wording,
): ThinChart {
  const words = wording.messages.studioSleep.scores;
  const period = periodOfNights(days, wording);
  const latest = days.at(-1);
  const latestScore = latest === undefined ? null : scoreOf(latest);
  return {
    ...thinColumnsOf(days, current, scoreOf, String, wording),
    summary: [
      average === null
        ? words.none(period)
        : words.summary(
            period,
            Math.round(average.value),
            wording.messages.studioWindow.over.nights(average.periods),
          ),
      ...(latestScore === null ? [] : [words.lastNight(latestScore)]),
    ].join(" "),
  };
}

export function stageChartOf(
  days: readonly GarminDay[],
  stage: StageName,
  current: CalendarDateText | undefined,
  wording: Wording,
): ThinChart {
  const { formats, messages } = wording;
  const period = periodOfNights(days, wording);
  const average = averageOf(presentValues(days, stageOf(stage)));
  return {
    ...thinColumnsOf(
      days,
      current,
      stageOf(stage),
      formats.formatDuration,
      wording,
    ),
    summary:
      average === null
        ? messages.studioSleep.nights.noDuration(period)
        : messages.studioSleep.stageChart.summary(
            period,
            formats.formatDuration(average),
          ),
  };
}

function averageDuration(
  days: readonly GarminDay[],
  valueOf: (day: GarminDay) => number | null,
  { formats }: Wording,
): string {
  const average = averageOf(presentValues(days, valueOf));
  return average === null ? NO_VALUE : formats.formatDuration(average);
}

export function stageFactsOf(
  chosen: GarminDay | undefined,
  days: readonly GarminDay[],
  wording: Wording,
): readonly Fact[] {
  const { formats, messages } = wording;
  const week = lastDays(days, SHORT_NIGHTS);
  return STAGES.map((stage) => {
    const seconds = chosen === undefined ? null : stageOf(stage)(chosen);
    return {
      key: stage,
      label: messages.studioSleep.stages[stage],
      value: seconds === null ? NO_VALUE : formats.formatDuration(seconds),
      second: averageDuration(week, stageOf(stage), wording),
      stage,
    };
  });
}

export function averageScoreText(average: PeriodAverage | null): string {
  return average === null ? NO_VALUE : String(Math.round(average.value));
}

export function averageFactsOf(
  days: readonly GarminDay[],
  averages: SleepAverages,
  wording: Wording,
): readonly Fact[] {
  const { formats, messages } = wording;
  const { facts } = messages.studioSleep;
  const { over } = messages.studioWindow;
  const periodOf = (average: PeriodAverage | null): string | undefined =>
    average === null ? undefined : over.nights(average.periods);
  return [
    {
      key: "score",
      label: facts.averageScore,
      value: averageScoreText(averages.score),
      note: periodOf(averages.score),
    },
    {
      key: "asleep",
      label: facts.averageSleep,
      value:
        averages.asleep === null
          ? NO_VALUE
          : formats.formatDuration(averages.asleep.value),
      note: periodOf(averages.asleep),
    },
    {
      key: "scored",
      label: facts.nightsScored,
      value: facts.scored(presentValues(days, scoreOf).length, days.length),
    },
  ];
}

export function averageStageFactsOf(
  days: readonly GarminDay[],
  wording: Wording,
): readonly Fact[] {
  return STAGES.map((stage) => ({
    key: stage,
    label: wording.messages.studioSleep.stages[stage],
    value: averageDuration(days, stageOf(stage), wording),
    stage,
  }));
}

export function oneStageFactsOf(
  days: readonly GarminDay[],
  stage: StageName,
  wording: Wording,
): readonly Fact[] {
  const { formats, messages } = wording;
  const words = messages.studioSleep;
  const read = days.flatMap((day) => {
    const seconds = stageOf(stage)(day);
    return seconds === null ? [] : [{ date: day.date, seconds }];
  });
  const byLength = [...read].sort(
    (left, right) => right.seconds - left.seconds,
  );
  const longest = byLength[0];
  const shortest = byLength.at(-1);
  const latest = days.at(-1);
  const latestSeconds = latest === undefined ? null : stageOf(stage)(latest);
  const dated = (
    key: string,
    label: string,
    night: (typeof read)[number] | undefined,
  ): readonly Fact[] =>
    night === undefined
      ? []
      : [
          {
            key,
            label,
            value: formats.formatDuration(night.seconds),
            note: formats.formatDate(toLocalDate(night.date)),
          },
        ];
  return [
    {
      key: "latest",
      label: words.nights.lastNight,
      value:
        latestSeconds === null
          ? NO_VALUE
          : formats.formatDuration(latestSeconds),
    },
    {
      key: "week",
      label: words.facts.average(SHORT_NIGHTS),
      value: averageDuration(
        lastDays(days, SHORT_NIGHTS),
        stageOf(stage),
        wording,
      ),
    },
    {
      key: "month",
      label: words.facts.average(days.length),
      value: averageDuration(days, stageOf(stage), wording),
    },
    ...dated("longest", words.facts.longest, longest),
    ...dated("shortest", words.facts.shortest, shortest),
  ];
}

export interface ScoreRingView {
  readonly fraction: number | null;
  readonly value: string;
  readonly reading: string;
  readonly notes: readonly string[];
}

export function scoreRingOf(
  chosen: GarminDay | undefined,
  days: readonly GarminDay[],
  average: PeriodAverage | null,
  { formats, messages }: Wording,
): ScoreRingView {
  const words = messages.studioSleep.ring;
  const score = chosen === undefined ? null : scoreOf(chosen);
  const scored = days.flatMap((day) => {
    const each = scoreOf(day);
    return each === null ? [] : [{ date: day.date, score: each }];
  });
  const best = [...scored].sort((left, right) => right.score - left.score)[0];
  const difference =
    score === null || average === null
      ? null
      : score - Math.round(average.value);
  const compared =
    difference === null || average === null
      ? []
      : [
          difference === 0
            ? words.same(Math.round(average.value), average.periods)
            : difference > 0
              ? words.above(
                  difference,
                  Math.round(average.value),
                  average.periods,
                )
              : words.below(
                  -difference,
                  Math.round(average.value),
                  average.periods,
                ),
        ];
  return {
    fraction: score === null ? null : score / HIGHEST_SCORE,
    value: score === null ? NO_VALUE : String(score),
    reading: score === null ? words.noScore : words.reading(score),
    notes: [
      ...(score === null ? [words.noScore] : compared),
      ...(best === undefined
        ? []
        : [
            words.best(
              best.score,
              formats.formatDate(toLocalDate(best.date)),
              days.length,
            ),
          ]),
    ],
  };
}

export function bestInNights(
  days: readonly GarminDay[],
  chosen: CalendarDateText,
): number | null {
  const scores = days
    .filter(({ date }) => date <= chosen)
    .map(scoreOf)
    .reverse();
  const score = scores[0];
  if (score == null) {
    return null;
  }
  const matched = scores
    .slice(1)
    .findIndex((earlier) => earlier !== null && earlier >= score);
  const nights = matched === -1 ? scores.length : matched + 1;
  return nights >= LEAST_NIGHTS_FOR_A_BEST ? nights : null;
}

export function sleepSentence(
  days: readonly GarminDay[],
  chosen: CalendarDateText,
  today: CalendarDateText,
  { formats, messages }: Wording,
): Sentence {
  const words = messages.studioSleep.sentences;
  const night = days.find(({ date }) => date === chosen)?.sleep ?? null;
  const name = formats.formatDayInFull(toLocalDate(chosen));
  if (night === null) {
    if (chosen !== today) {
      return words.notRecorded(name);
    }
    const latest = [...days].reverse().find(({ sleep }) => sleep !== null);
    return words.notRecordedYet(
      latest === undefined
        ? null
        : formats.formatDayInFull(toLocalDate(latest.date)),
    );
  }
  const facts: NightFacts = {
    asleep:
      night.totalSeconds === null
        ? null
        : formats.formatDuration(night.totalSeconds),
    start: night.startLocal === null ? null : timeOf(night.startLocal),
    end: night.endLocal === null ? null : timeOf(night.endLocal),
    score: night.score,
    bestIn: bestInNights(days, chosen),
  };
  return chosen === today
    ? words.lastNight(facts)
    : words.pastNight(name, facts);
}

export function sleepStripDay(
  date: CalendarDateText,
  day: GarminDay | undefined,
  { formats, messages }: Wording,
): StripDay {
  const words = messages.studioSleep.strip;
  const local = toLocalDate(date);
  const name = formats.formatDayInFull(local);
  const head = {
    key: date,
    weekday: formats.formatWeekday(local),
    number: String(local.getDate()),
  };
  const night = day?.sleep ?? null;
  if (night === null) {
    return {
      ...head,
      mark: { kind: "none" },
      reading: words.notRecorded(name),
    };
  }
  return night.score === null
    ? { ...head, mark: { kind: "dash" }, reading: words.noScore(name) }
    : {
        ...head,
        mark: { kind: "text", text: String(night.score) },
        reading: words.scored(name, night.score),
      };
}

export function nightTitle(
  chosen: CalendarDateText,
  { formats, messages }: Wording,
): string {
  const evening = toLocalDate(addDays(chosen, -1));
  return messages.studioSleep.nightOf(
    `${formats.formatWeekdayInFull(evening)} ${formats.formatDayOfMonth(evening)}`,
    formats.formatDayInFull(toLocalDate(chosen)),
  );
}
