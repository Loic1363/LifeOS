import type { AreaInsightsResponse, InsightChart } from "@lifeos/contracts";
import type { ChartInsight, TrackColumn } from "../../../../ui";
import { chartInsightOf } from "../../insight-view";

export const MOST_LINE_CHARACTERS = 50;

export interface PlacedInsight {
  readonly line: ChartInsight | undefined;
  readonly markedKey: string | undefined;
  readonly boxText: string | undefined;
}

export const NO_INSIGHT: PlacedInsight = {
  line: undefined,
  markedKey: undefined,
  boxText: undefined,
};

export function insightTextOf(insight: ChartInsight): string {
  return insight.parts.map((part) => part.text).join("");
}

export function placedInsight(
  insights: AreaInsightsResponse | undefined,
  chart: InsightChart,
): PlacedInsight {
  const view = chartInsightOf(insights, chart);
  if (view === undefined) {
    return NO_INSIGHT;
  }
  const rule = insights?.charts.find((each) => each.chart === chart)?.insight
    ?.rule;
  const text = insightTextOf(view.insight);
  return rule !== "average" && text.length <= MOST_LINE_CHARACTERS
    ? { line: view.insight, markedKey: view.markedKey, boxText: undefined }
    : { line: undefined, markedKey: view.markedKey, boxText: text };
}

export function withDetail<Column extends TrackColumn>(
  columns: readonly Column[],
  key: string | undefined,
  text: string | undefined,
): readonly Column[] {
  if (text === undefined) {
    return columns;
  }
  const target = columns.some((column) => column.key === key)
    ? key
    : columns.at(-1)?.key;
  return columns.map((column) =>
    column.key === target
      ? {
          ...column,
          detail:
            column.detail === undefined ? text : `${column.detail} · ${text}`,
        }
      : column,
  );
}
