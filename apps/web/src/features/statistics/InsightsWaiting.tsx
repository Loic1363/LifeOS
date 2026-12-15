import type { ReactElement } from "react";
import {
  CHART_NOTE,
  CHART_TITLE,
  LINKS_TITLE,
  TODAY_TITLE,
  WEEKDAYS_TITLE,
  WEEK_TITLE,
  type SentenceView,
} from "./insights-view";
import styles from "./insights.module.css";
import { InsightsColumns, type InsightsLayout } from "./InsightsColumns";
import { InsightSentences } from "./InsightSentences";

const WAITING_SENTENCES: readonly SentenceView[] = [
  { title: TODAY_TITLE, text: "", said: false },
  { title: WEEK_TITLE, text: "", said: false },
];

export interface InsightsWaitingProps {
  layout: InsightsLayout;
  seriesCount: number;
}

export function InsightsWaiting({
  layout,
  seriesCount,
}: InsightsWaitingProps): ReactElement {
  const places = Array.from({ length: seriesCount }, (_, index) => index);
  return (
    <div className={styles["content"]} data-state="loading" aria-busy="true">
      <InsightSentences sentences={WAITING_SENTENCES} />
      <InsightsColumns
        layout={layout}
        rail={
          <div className={styles["block"]}>
            <h2 className={styles["heading"]}>{LINKS_TITLE}</h2>
            <div className={styles["waitingLinks"]} />
          </div>
        }
      >
        <div className={styles["block"]}>
          <h2 className={styles["heading"]}>{CHART_TITLE}</h2>
          <div className={styles["legend"]}>
            {[...places, seriesCount].map((place) => (
              <div key={place} className={styles["waitingSeries"]} />
            ))}
          </div>
          <div className={styles["waitingChart"]} />
          <p className={styles["quiet"]}>{CHART_NOTE}</p>
        </div>
        <div className={styles["block"]}>
          <h2 className={styles["heading"]}>{WEEKDAYS_TITLE}</h2>
          <div className={styles["weeks"]} data-columns={layout.columns}>
            {places.map((place) => (
              <div key={place} className={styles["waitingWeek"]} />
            ))}
          </div>
        </div>
      </InsightsColumns>
    </div>
  );
}
