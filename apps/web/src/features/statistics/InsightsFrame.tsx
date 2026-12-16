import type { StatisticsInsightsResponse } from "@lifeos/contracts";
import type { ReactElement, ReactNode } from "react";
import type { ServerState } from "../../data";
import {
  PageHeader,
  SectionTabs,
  SegmentedControl,
  useElementWidth,
  useTheme,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import {
  SINCE_START,
  askedPeriodOf,
  periodLine,
  periodOptions,
  type AskedPeriod,
} from "./insights-period";
import {
  INSIGHTS_TABS,
  insightsTabAddress,
  type InsightsTabKey,
} from "./insights-tabs";
import { LOAD_FAILURE, PAGE_TITLE, SECTION_NAME } from "./insights-view";
import styles from "./insights.module.css";

export interface InsightsNavigation {
  readonly asked: AskedPeriod;
  readonly onAsked: (asked: AskedPeriod) => void;
  readonly onTab: (key: InsightsTabKey) => void;
}

export interface InsightsFrameProps extends InsightsNavigation {
  tab: InsightsTabKey;
  query: ServerState<StatisticsInsightsResponse>;
  children: (width: number) => ReactNode;
}

export function InsightsFrame({
  tab,
  query,
  asked,
  onAsked,
  onTab,
  children,
}: InsightsFrameProps): ReactElement {
  const [page, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const narrow = width > 0 && width < sizesPx.insightsTwoColumns;
  const { data } = query;
  return (
    <div
      ref={page}
      className={styles["page"]}
      data-columns={narrow ? "one" : "two"}
    >
      <PageHeader
        title={PAGE_TITLE}
        actions={
          <SegmentedControl
            label="Period"
            options={periodOptions(data, narrow ? "narrow" : "regular")}
            value={asked === null ? SINCE_START : String(asked)}
            onChange={(chosen) => {
              onAsked(askedPeriodOf(chosen));
            }}
          />
        }
      >
        <span className={styles["quiet"]}>{SECTION_NAME}</span>
      </PageHeader>
      <div className={styles["tabs"]}>
        <SectionTabs
          label={PAGE_TITLE}
          tabs={INSIGHTS_TABS.map(({ key, label, path }) => ({
            key,
            label,
            href: insightsTabAddress(path, asked),
          }))}
          current={tab}
          onFollow={(followed) => {
            const target = INSIGHTS_TABS.find(({ key }) => key === followed);
            if (target !== undefined) {
              onTab(target.key);
            }
          }}
        />
        <p className={styles["period"]} data-quick={asked !== null}>
          {data === undefined ? "" : periodLine(data)}
        </p>
      </div>
      <LoadFailure queries={[query]} message={LOAD_FAILURE} />
      {children(width)}
    </div>
  );
}
