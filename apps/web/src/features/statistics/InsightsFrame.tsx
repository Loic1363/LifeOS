import type { ReactElement, ReactNode } from "react";
import {
  PageHeader,
  SectionTabs,
  useElementWidth,
  useTheme,
  type BoardSpan,
} from "../../ui";
import { LoadFailure, type RetryableQuery } from "../areas/LoadFailure";
import type { AskedPeriod } from "./insights-period";
import {
  INSIGHTS_TABS,
  insightsTabAddress,
  type InsightsTabKey,
} from "./insights-tabs";
import { LOAD_FAILURE, PAGE_TITLE, SECTION_NAME } from "./insights-view";
import styles from "./insights.module.css";

export interface InsightsTabNavigation {
  readonly asked: AskedPeriod;
  readonly onTab: (key: InsightsTabKey) => void;
}

export interface InsightsFrameProps extends InsightsTabNavigation {
  tab: InsightsTabKey;
  queries: readonly RetryableQuery[];
  actions: (span: BoardSpan) => ReactNode;
  line: string;
  lineMayWrap?: boolean;
  children: (width: number) => ReactNode;
}

export function InsightsFrame({
  tab,
  queries,
  asked,
  onTab,
  actions,
  line,
  lineMayWrap = false,
  children,
}: InsightsFrameProps): ReactElement {
  const [page, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const narrow = width > 0 && width < sizesPx.insightsTwoColumns;
  return (
    <div
      ref={page}
      className={styles["page"]}
      data-columns={narrow ? "one" : "two"}
    >
      <PageHeader
        title={PAGE_TITLE}
        actions={actions(narrow ? "narrow" : "regular")}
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
        <p className={styles["period"]} data-quick={lineMayWrap}>
          {line}
        </p>
      </div>
      <LoadFailure queries={queries} message={LOAD_FAILURE} />
      {children(width)}
    </div>
  );
}
