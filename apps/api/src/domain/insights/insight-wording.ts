import type { CalendarDate } from "../calendar/calendar-date.js";
import type { Language } from "../language/language.js";
import { toolsOf } from "../language/language-tools.js";
import type {
  AverageFact,
  Fact,
  FactRule,
  RecordFact,
  StreakFact,
  WeekFact,
} from "./fact.js";
import { averageText, valueText } from "./insight-values.js";
import { whenOf } from "./insight-when.js";
import { type InsightWords, insightWordsOf } from "./insight-words.js";
import type { Direction, Metric, Tone } from "./metric.js";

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

function plain(text: string): SentencePart {
  return { text, figure: false };
}

function figure(text: string): SentencePart {
  return { text, figure: true };
}

function textOf(parts: readonly SentencePart[]): string {
  return parts.map((part) => part.text).join("");
}

function isBest(tone: Tone, direction: Direction): boolean {
  return tone === "good" && direction === "high";
}

function valueParts(
  metric: Metric,
  value: number,
  language: Language,
): readonly SentencePart[] {
  const text = valueText(value, metric.unit, language);
  const { subjects } = insightWordsOf(language);
  return [
    ...(metric.subject === undefined
      ? []
      : [plain(subjects[metric.subject].leading)]),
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
  language: Language,
): readonly SentencePart[] {
  const words = insightWordsOf(language);
  return withFollowing(
    valueParts(metric, fact.point.shown, language),
    words.afterRecord(
      whenOf(metric.period, fact.point.date, today, language),
      isBest(fact.tone, fact.direction)
        ? words.best
        : words.extremes[metric.extremes][fact.direction],
      toolsOf(language).count(fact.periods, words.periods[metric.period]),
    ),
  );
}

function subjectFollowing(metric: Metric, words: InsightWords): string {
  return metric.subject === undefined
    ? ""
    : words.subjects[metric.subject].following;
}

function streakParts(
  fact: StreakFact,
  metric: Metric,
  language: Language,
): readonly SentencePart[] {
  const words = insightWordsOf(language);
  const { nounFor } = toolsOf(language);
  return [
    figure(String(fact.periods)),
    plain(
      words.afterStreak(
        nounFor(fact.periods, words.periods[metric.period]),
        subjectFollowing(metric, words),
        words.streakSides[fact.side],
      ),
    ),
  ];
}

function weekParts(
  fact: WeekFact,
  metric: Metric,
  language: Language,
): readonly SentencePart[] {
  const words = insightWordsOf(language);
  const word = isBest(fact.tone, fact.direction) ? "best" : fact.direction;
  return [
    plain(words.weekOf(words.weekWords[word], subjectFollowing(metric, words))),
    figure(String(fact.weeks)),
    plain(words.afterWeeks),
  ];
}

function inLineParts(
  fact: AverageFact,
  metric: Metric,
  language: Language,
): readonly SentencePart[] {
  const words = insightWordsOf(language);
  const average = averageText(fact.average, metric.unit, language);
  return [
    plain(words.inLine(fact.periods, words.periods[metric.period])),
    figure(average.figure),
    plain(`${average.unit})`),
  ];
}

function offAverageParts(
  fact: AverageFact,
  metric: Metric,
  today: CalendarDate,
  language: Language,
): readonly SentencePart[] {
  const words = insightWordsOf(language);
  const average = averageText(fact.average, metric.unit, language);
  return withFollowing(
    valueParts(metric, fact.point.shown, language),
    words.afterAverage(
      whenOf(metric.period, fact.point.date, today, language),
      fact.periods,
      words.periods[metric.period],
      `${average.figure}${average.unit}`,
    ),
  );
}

function partsOf(
  fact: Fact,
  metric: Metric,
  today: CalendarDate,
  language: Language,
): readonly SentencePart[] {
  switch (fact.rule) {
    case "record":
      return recordParts(fact, metric, today, language);
    case "streak":
      return streakParts(fact, metric, language);
    case "week":
      return weekParts(fact, metric, language);
    case "average":
      return fact.position === "inLine"
        ? inLineParts(fact, metric, language)
        : offAverageParts(fact, metric, today, language);
  }
}

function periodKindOf(fact: Fact, metric: Metric): SentencePeriodKind {
  return metric.period === "week" && fact.rule !== "week" ? "week" : "day";
}

export function sentenceOf(
  fact: Fact,
  metric: Metric,
  today: CalendarDate,
  language: Language,
): InsightSentence {
  const parts = partsOf(fact, metric, today, language);
  return {
    text: textOf(parts),
    parts,
    tone: fact.tone,
    rule: fact.rule,
    period: { kind: periodKindOf(fact, metric), date: fact.point.date },
  };
}
