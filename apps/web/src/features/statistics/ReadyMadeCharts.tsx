import type { StatisticsChartInput } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { Button } from "../../ui";
import type { ReadyMadeChart } from "./chart-draft";
import { EMPTY_INVITATION, EMPTY_TITLE, OFFERED_TITLE } from "./my-charts-view";
import styles from "./my-charts.module.css";

export interface ReadyMadeChartsProps {
  offers: readonly ReadyMadeChart[];
  empty: boolean;
  busy: boolean;
  onAdd: (chart: StatisticsChartInput) => void;
}

export function ReadyMadeCharts({
  offers,
  empty,
  busy,
  onAdd,
}: ReadyMadeChartsProps): ReactElement {
  const title = empty ? EMPTY_TITLE : OFFERED_TITLE;
  return (
    <section
      className={styles["offers"]}
      aria-label={title}
      data-after-charts={!empty}
    >
      <h2 className={styles["title"]}>{title}</h2>
      {empty && <p className={styles["invitation"]}>{EMPTY_INVITATION}</p>}
      <ul className={styles["offerList"]}>
        {offers.map(({ chart, description }) => (
          <li key={chart.title} className={styles["offer"]}>
            <div className={styles["names"]}>
              <span className={styles["offerName"]}>{chart.title}</span>
              <span className={styles["offerText"]}>{description}</span>
            </div>
            <Button
              label={`Add ${chart.title}`}
              disabled={busy}
              onClick={() => {
                onAdd(chart);
              }}
            >
              Add
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
