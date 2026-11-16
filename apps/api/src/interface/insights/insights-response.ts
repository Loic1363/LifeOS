import {
  type AreaInsightsResponse,
  areaInsightsResponseSchema,
} from "@lifeos/contracts";
import type { AreaInsightsView } from "../../application/insights/get-area-insights.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek, isoWeekOf } from "../../domain/calendar/iso-week.js";
import type { InsightSentence } from "../../domain/insights/insight-wording.js";

function periodKey({ kind, date }: InsightSentence["period"]): string {
  return kind === "week"
    ? formatIsoWeek(isoWeekOf(date))
    : formatCalendarDate(date);
}

function toInsight(sentence: InsightSentence) {
  return {
    text: sentence.text,
    parts: sentence.parts.map(({ text, figure }) => ({ text, figure })),
    tone: sentence.tone,
    rule: sentence.rule,
    period: { kind: sentence.period.kind, key: periodKey(sentence.period) },
  };
}

export function toAreaInsightsResponse({
  area,
  date,
  charts,
}: AreaInsightsView): AreaInsightsResponse {
  return areaInsightsResponseSchema.parse({
    area,
    date: formatCalendarDate(date),
    charts: charts.map(({ chart, exerciseId, insight }) => ({
      chart,
      exerciseId,
      insight: insight === null ? null : toInsight(insight),
    })),
  });
}
