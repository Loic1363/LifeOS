import type { StatisticsPeriodDays } from "@lifeos/contracts";

export const INSIGHTS_PERIOD_PARAMETER = "days";
export const INSIGHTS_SERIES_PARAMETER = "series";

export const INSIGHTS_TABS = [
  { key: "overview", label: "Overview", path: "/statistics/insights" },
  {
    key: "allSeries",
    label: "All series",
    path: "/statistics/insights/all-series",
  },
  {
    key: "myCharts",
    label: "My charts",
    path: "/statistics/insights/my-charts",
  },
] as const;

export type InsightsTab = (typeof INSIGHTS_TABS)[number];
export type InsightsTabKey = InsightsTab["key"];

export function insightsTabPath(key: InsightsTabKey): string {
  return INSIGHTS_TABS.find((tab) => tab.key === key)?.path ?? "";
}

export function insightsTabAddress(
  path: string,
  asked: StatisticsPeriodDays | null,
): string {
  return asked === null
    ? path
    : `${path}?${INSIGHTS_PERIOD_PARAMETER}=${String(asked)}`;
}
