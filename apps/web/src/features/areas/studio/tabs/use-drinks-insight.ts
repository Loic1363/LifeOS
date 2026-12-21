import type { InsightChart } from "@lifeos/contracts";
import { useWording } from "../../../../ui";
import type { ChartInsightView } from "../../insight-view";
import type { StudioDrinksData } from "../studio-drinks-data";
import { insightWithPeriod } from "../studio-insight";

export function useDrinksInsight(
  data: StudioDrinksData,
  chart: InsightChart,
  averagedOver: string | null,
): ChartInsightView | undefined {
  const { studioWindow } = useWording().messages;
  return insightWithPeriod(
    data.insights,
    chart,
    averagedOver === null ? null : studioWindow.averagePeriod(averagedOver),
  );
}
