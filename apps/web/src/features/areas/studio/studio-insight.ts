import type { AreaInsightsResponse, InsightChart } from "@lifeos/contracts";
import { chartInsightOf, type ChartInsightView } from "../insight-view";

export function insightWithPeriod(
  insights: AreaInsightsResponse | undefined,
  chart: InsightChart,
  averagePeriod: string | null,
): ChartInsightView | undefined {
  const view = chartInsightOf(insights, chart);
  const rule = insights?.charts.find((each) => each.chart === chart)?.insight
    ?.rule;
  return view === undefined || rule !== "streak" || averagePeriod === null
    ? view
    : {
        ...view,
        insight: {
          ...view.insight,
          parts: [
            ...view.insight.parts,
            { text: ` ${averagePeriod}`, figure: false },
          ],
        },
      };
}
