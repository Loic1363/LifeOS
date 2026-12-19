import { useId, type CSSProperties, type ReactElement } from "react";
import { SeriesSwatch, useWording } from "../../ui";
import type { SeriesView } from "./insights-view";
import styles from "./insights.module.css";

const PERCENT = 100;

function WeekOf({ view }: { view: SeriesView }): ReactElement {
  const titleId = useId();
  return (
    <li className={styles["week"]}>
      <h3 id={titleId} className={styles["weekTitle"]}>
        <SeriesSwatch area={view.area} pattern={view.pattern} />
        {view.label}
        <span className={styles["weekUnit"]}>{view.unitLabel}</span>
      </h3>
      <ul className={styles["weekdays"]} aria-labelledby={titleId}>
        {view.weekdays.map((weekday) => (
          <li key={weekday.name} className={styles["weekday"]}>
            <span className={styles["weekdayValue"]}>{weekday.value}</span>
            <span className={styles["weekdayPlot"]} aria-hidden="true">
              <span
                className={styles["weekdayBar"]}
                data-part="bar"
                style={
                  {
                    "--bar-height": `${String(weekday.share * PERCENT)}%`,
                  } as CSSProperties
                }
              />
            </span>
            <span className={styles["weekdayName"]}>{weekday.name}</span>
            <span className={styles["weekdayDays"]}>{weekday.days}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

export interface WeekdayAveragesProps {
  views: readonly SeriesView[];
  columns: "one" | "two";
}

export function WeekdayAverages({
  views,
  columns,
}: WeekdayAveragesProps): ReactElement {
  const words = useWording().messages.statistics.overview;
  const headingId = useId();
  return (
    <section className={styles["block"]} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles["heading"]}>
        {words.weekdays}
      </h2>
      <ul className={styles["weeks"]} data-columns={columns}>
        {views.map((view) => (
          <WeekOf key={view.key} view={view} />
        ))}
      </ul>
    </section>
  );
}
