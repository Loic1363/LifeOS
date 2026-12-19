import type { ReactElement } from "react";
import type { SentenceView } from "./insights-view";
import styles from "./insights.module.css";
import { InsightsColumns, type InsightsLayout } from "./InsightsColumns";
import { InsightSentences } from "./InsightSentences";
import { useWording } from "../../ui";

export interface InsightsWaitingProps {
  layout: InsightsLayout;
  seriesCount: number;
}

export function InsightsWaiting({
  layout,
  seriesCount,
}: InsightsWaitingProps): ReactElement {
  const words = useWording().messages.statistics.overview;
  const waitingSentences: readonly SentenceView[] = [
    { title: words.today, text: "", said: false },
    { title: words.thisWeek, text: "", said: false },
  ];
  const places = Array.from({ length: seriesCount }, (_, index) => index);
  return (
    <div className={styles["content"]} data-state="loading" aria-busy="true">
      <InsightSentences sentences={waitingSentences} />
      <InsightsColumns
        layout={layout}
        rail={
          <div className={styles["block"]}>
            <h2 className={styles["heading"]}>{words.links}</h2>
            <div className={styles["waitingLinks"]} />
          </div>
        }
      >
        <div className={styles["block"]}>
          <h2 className={styles["heading"]}>{words.chart}</h2>
          <div className={styles["legend"]}>
            {[...places, seriesCount].map((place) => (
              <div key={place} className={styles["waitingSeries"]} />
            ))}
          </div>
          <div className={styles["waitingChart"]} />
          <p className={styles["quiet"]}>{words.chartNote}</p>
        </div>
        <div className={styles["block"]}>
          <h2 className={styles["heading"]}>{words.weekdays}</h2>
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
