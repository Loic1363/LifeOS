import type { ReactElement } from "react";
import type { StudioSpan } from "../../../ui";
import type { InsightsAddress } from "../styled-insights";
import { AftermathTab } from "./AftermathTab";
import { DriversTab } from "./DriversTab";
import { MyChartsTab } from "./MyChartsTab";
import { OverviewTab } from "./OverviewTab";
import { ProgressTab } from "./ProgressTab";
import type { StudioInsightsTab } from "./studio-insights-tabs";

export interface StudioInsightsPanelProps {
  tab: StudioInsightsTab;
  address: InsightsAddress;
  span: StudioSpan;
}

export function StudioInsightsPanel({
  tab,
  address,
  span,
}: StudioInsightsPanelProps): ReactElement {
  switch (tab) {
    case "overview":
      return <OverviewTab address={address} span={span} />;
    case "drivers":
      return <DriversTab address={address} span={span} />;
    case "aftermath":
      return <AftermathTab address={address} span={span} />;
    case "progress":
      return <ProgressTab />;
    case "myCharts":
      return <MyChartsTab span={span} />;
  }
}
