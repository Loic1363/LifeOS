import type { ReactElement, ReactNode } from "react";
import {
  PageHeader,
  SectionTabs,
  useElementWidth,
  useTheme,
  type BoardSpan,
  useWording,
} from "../../ui";
import { LoadFailure, type RetryableQuery } from "../areas/LoadFailure";
import type { AskedPeriod } from "./insights-period";
import {
  INSIGHTS_TABS,
  insightsTabAddress,
  type InsightsTabKey,
} from "./insights-tabs";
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
  const words = useWording().messages.statistics;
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
        title={words.title}
        actions={actions(narrow ? "narrow" : "regular")}
      >
        <span className={styles["quiet"]}>{words.section}</span>
      </PageHeader>
      <div className={styles["tabs"]}>
        <SectionTabs
          label={words.title}
          tabs={INSIGHTS_TABS.map(({ key, path }) => ({
            key,
            label: words.tabs[key],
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
      <LoadFailure queries={queries} message={words.loadFailed} />
      {children(width)}
    </div>
  );
}
