import type { CalendarDate } from "../calendar/calendar-date.js";
import type { Language } from "../language/language.js";
import { type InsightSentence, sentenceOf } from "./insight-wording.js";
import { type MetricSeries, mostNotableFact } from "./most-notable-fact.js";

export function chartInsight(
  candidates: readonly MetricSeries[],
  today: CalendarDate,
  language: Language,
): InsightSentence | null {
  const notable = mostNotableFact(candidates, today);
  return notable === null
    ? null
    : sentenceOf(notable.fact, notable.metric, today, language);
}
