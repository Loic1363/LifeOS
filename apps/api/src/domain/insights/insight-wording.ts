import type { CalendarDate } from "../calendar/calendar-date.js";
import type {
  AverageFact,
  Fact,
  FactRule,
  RecordFact,
  StreakFact,
  StreakSide,
  WeekFact,
} from "./fact.js";
import { averageText, valueText } from "./insight-values.js";
import { whenOf } from "./insight-when.js";
import {
  type Direction,
  type Metric,
  PERIOD_NOUNS,
  type Tone,
} from "./metric.js";

export interface SentencePart {
  readonly text: string;
  readonly figure: boolean;
}

export type SentencePeriodKind = "day" | "week";

export interface InsightSentence {
  readonly text: string;
  readonly parts: readonly SentencePart[];
  readonly tone: Tone;
  readonly rule: FactRule;
  readonly period: {
    readonly kind: SentencePeriodKind;
    readonly date: CalendarDate;
  };
}

const BEST = "best";

const WEEK_WORDS: Readonly<Record<Direction, string>> = {
  high: "highest",
  low: "lowest",
};

const STREAK_SIDE_TEXT: Readonly<Record<StreakSide, string>> = {
  above: "above your average",
  below: "below your average",
  onPlan: "on plan",
  behindPlan: "behind plan",
};

function plain(text: string): SentencePart {
  return { text, figure: false };
}

function figure(text: string): SentencePart {
  return { text, figure: true };
}

function textOf(parts: readonly SentencePart[]): string {
  return parts.map((part) => part.text).join("");
}

function nounOf(metric: Metric, count: number): string {
  const noun = PERIOD_NOUNS[metric.period];
  return count === 1 ? noun.one : noun.several;
}

function isBest(tone: Tone, direction: Direction): boolean {
  return tone === "good" && direction === "high";
}

function valueParts(metric: Metric, value: number): readonly SentencePart[] {
  const text = valueText(value, metric.unit);
  const lead =
    metric.subject === undefined ? [] : [plain(`${metric.subject.leading} `)];
  return [
    ...lead,
    figure(text.figure),
    ...(text.unit === "" ? [] : [plain(text.unit)]),
  ];
}

function withFollowing(
  parts: readonly SentencePart[],
  text: string,
): readonly SentencePart[] {
  const last = parts.at(-1);
  return last === undefined || last.figure
    ? [...parts, plain(text)]
    : [...parts.slice(0, -1), plain(`${last.text}${text}`)];
}

function recordParts(
  fact: RecordFact,
  metric: Metric,
  today: CalendarDate,
): readonly SentencePart[] {
  const word = isBest(fact.tone, fact.direction)
    ? BEST
    : metric.words[fact.direction];
  return withFollowing(
    valueParts(metric, fact.point.shown),
    ` ${whenOf(metric.period, fact.point.date, today)}, your ${word} in ${String(fact.periods)} ${nounOf(metric, fact.periods)}`,
  );
}

function subjectFollowing(metric: Metric): string {
  return metric.subject === undefined ? "" : ` of ${metric.subject.following}`;
}

function streakParts(
  fact: StreakFact,
  metric: Metric,
): readonly SentencePart[] {
  return [
    figure(String(fact.periods)),
    plain(
      ` ${nounOf(metric, fact.periods)}${subjectFollowing(metric)} ${STREAK_SIDE_TEXT[fact.side]} in a row`,
    ),
  ];
}

function weekParts(fact: WeekFact, metric: Metric): readonly SentencePart[] {
  const word = isBest(fact.tone, fact.direction)
    ? BEST
    : WEEK_WORDS[fact.direction];
  return [
    plain(`Your ${word} week${subjectFollowing(metric)} in `),
    figure(String(fact.weeks)),
    plain(" weeks"),
  ];
}

function averageName(fact: AverageFact, metric: Metric): string {
  return `${String(fact.periods)}-${PERIOD_NOUNS[metric.period].one} average`;
}

function inLineParts(
  fact: AverageFact,
  metric: Metric,
): readonly SentencePart[] {
  const average = averageText(fact.average, metric.unit);
  return [
    plain(`In line with your ${averageName(fact, metric)} (`),
    figure(average.figure),
    plain(`${average.unit})`),
  ];
}

function offAverageParts(
  fact: AverageFact,
  metric: Metric,
  today: CalendarDate,
): readonly SentencePart[] {
  const average = averageText(fact.average, metric.unit);
  return withFollowing(
    valueParts(metric, fact.point.shown),
    ` ${whenOf(metric.period, fact.point.date, today)}, ${averageName(fact, metric)} ${average.figure}${average.unit}`,
  );
}

function partsOf(
  fact: Fact,
  metric: Metric,
  today: CalendarDate,
): readonly SentencePart[] {
  switch (fact.rule) {
    case "record":
      return recordParts(fact, metric, today);
    case "streak":
      return streakParts(fact, metric);
    case "week":
      return weekParts(fact, metric);
    case "average":
      return fact.position === "inLine"
        ? inLineParts(fact, metric)
        : offAverageParts(fact, metric, today);
  }
}

function periodKindOf(fact: Fact, metric: Metric): SentencePeriodKind {
  return metric.period === "week" && fact.rule !== "week" ? "week" : "day";
}

export function sentenceOf(
  fact: Fact,
  metric: Metric,
  today: CalendarDate,
): InsightSentence {
  const parts = partsOf(fact, metric, today);
  return {
    text: textOf(parts),
    parts,
    tone: fact.tone,
    rule: fact.rule,
    period: { kind: periodKindOf(fact, metric), date: fact.point.date },
  };
}
