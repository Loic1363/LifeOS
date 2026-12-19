import type { StatisticsInsightsResponse } from "@lifeos/contracts";
import type { ReactElement, ReactNode } from "react";
import type { ServerState } from "../../data";
import { SegmentedControl, useWording } from "../../ui";
import { InsightsFrame, type InsightsTabNavigation } from "./InsightsFrame";
import {
  SINCE_START,
  askedPeriodOf,
  periodLine,
  periodOptions,
  type AskedPeriod,
} from "./insights-period";
import type { InsightsTabKey } from "./insights-tabs";

export interface InsightsNavigation extends InsightsTabNavigation {
  readonly onAsked: (asked: AskedPeriod) => void;
}

export interface InsightsPeriodFrameProps extends InsightsNavigation {
  tab: InsightsTabKey;
  query: ServerState<StatisticsInsightsResponse>;
  children: (width: number) => ReactNode;
}

export function InsightsPeriodFrame({
  tab,
  query,
  asked,
  onAsked,
  onTab,
  children,
}: InsightsPeriodFrameProps): ReactElement {
  const wording = useWording();
  const { data } = query;
  return (
    <InsightsFrame
      tab={tab}
      queries={[query]}
      asked={asked}
      onTab={onTab}
      actions={(span) => (
        <SegmentedControl
          label={wording.messages.statistics.period.label}
          options={periodOptions(data, span, wording)}
          value={asked === null ? SINCE_START : String(asked)}
          onChange={(chosen) => {
            onAsked(askedPeriodOf(chosen));
          }}
        />
      )}
      line={data === undefined ? "" : periodLine(data, wording)}
      lineMayWrap={asked !== null}
    >
      {children}
    </InsightsFrame>
  );
}
