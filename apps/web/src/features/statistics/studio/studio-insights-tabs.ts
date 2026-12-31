import { GraphNewIcon } from "@solar-icons/react/linear/graph-new";
import { GraphNewUpIcon } from "@solar-icons/react/linear/graph-new-up";
import { HistoryIcon } from "@solar-icons/react/linear/history";
import { Tuning2Icon } from "@solar-icons/react/linear/tuning-2";
import { WidgetAddIcon } from "@solar-icons/react/linear/widget-add";
import type { InsightsTabKey } from "../insights-tabs";

export const STUDIO_INSIGHTS_TABS = [
  "overview",
  "drivers",
  "aftermath",
  "progress",
  "myCharts",
] as const;

export type StudioInsightsTab = (typeof STUDIO_INSIGHTS_TABS)[number];

export const DRIVERS_MODES = ["habits", "bestDays"] as const;

export type DriversMode = (typeof DRIVERS_MODES)[number];

export const STUDIO_INSIGHTS_GLYPHS = {
  overview: GraphNewIcon,
  drivers: Tuning2Icon,
  aftermath: HistoryIcon,
  progress: GraphNewUpIcon,
  myCharts: WidgetAddIcon,
} as const;

const TAB_OF_PAGE: Readonly<Record<InsightsTabKey, StudioInsightsTab>> = {
  overview: "overview",
  allSeries: "overview",
  drivers: "drivers",
  bestDays: "drivers",
  aftermath: "aftermath",
  progress: "progress",
  myCharts: "myCharts",
};

const PAGE_OF_TAB: Readonly<Record<StudioInsightsTab, InsightsTabKey>> = {
  overview: "overview",
  drivers: "drivers",
  aftermath: "aftermath",
  progress: "progress",
  myCharts: "myCharts",
};

const PAGE_OF_MODE: Readonly<Record<DriversMode, InsightsTabKey>> = {
  habits: "drivers",
  bestDays: "bestDays",
};

export function studioTabOf(page: InsightsTabKey): StudioInsightsTab {
  return TAB_OF_PAGE[page];
}

export function pageOfTab(tab: StudioInsightsTab): InsightsTabKey {
  return PAGE_OF_TAB[tab];
}

export function driversModeOf(page: InsightsTabKey): DriversMode {
  return page === "bestDays" ? "bestDays" : "habits";
}

export function pageOfMode(mode: DriversMode): InsightsTabKey {
  return PAGE_OF_MODE[mode];
}

export function opensAtSeries(page: InsightsTabKey): boolean {
  return page === "allSeries";
}
