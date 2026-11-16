import type {
  AreaInsightsResponse,
  Insight,
  InsightChart,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { ChartInsight } from "../../ui";

export interface ChartInsightView {
  readonly insight: ChartInsight;
  readonly markedKey: string;
  readonly markedDate: Date | undefined;
}

function viewOf({ parts, tone, period }: Insight): ChartInsightView {
  return {
    insight: { parts, tone },
    markedKey: period.key,
    markedDate: period.kind === "day" ? toLocalDate(period.key) : undefined,
  };
}

export function chartInsightOf(
  insights: AreaInsightsResponse | undefined,
  chart: InsightChart,
  exerciseId: number | null = null,
): ChartInsightView | undefined {
  const insight = insights?.charts.find(
    (each) => each.chart === chart && each.exerciseId === exerciseId,
  )?.insight;
  return insight === null || insight === undefined
    ? undefined
    : viewOf(insight);
}
