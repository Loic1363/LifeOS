import { useId, type CSSProperties, type ReactElement } from "react";
import { SeriesName, useWording } from "../../../ui";
import type { SeriesView } from "../insights-view";
import { seriesColorOf } from "./series-colors";
import styles from "./overview.module.css";

export const MOST_WEEKDAY_SERIES = 4;

function WeekOf({ view }: { view: SeriesView }): ReactElement {
  const titleId = useId();
  return (
    <li
      className={styles["week"]}
      style={{ "--tone": seriesColorOf(view.key) } as CSSProperties}
    >
      <h3 id={titleId} className={styles["weekTitle"]}>
        <SeriesName label={view.label} color={seriesColorOf(view.key)} />
        <span className={styles["quiet"]}>{view.unitLabel}</span>
      </h3>
      <ul className={styles["weekdays"]} aria-labelledby={titleId}>
        {view.weekdays.map((weekday, order) => (
          <li key={weekday.name} className={styles["weekday"]}>
            <span className={styles["weekdayValue"]}>{weekday.value}</span>
            <span className={styles["weekdayPlot"]} aria-hidden="true">
              <span
                className={styles["weekdayBar"]}
                data-part="weekday-bar"
                style={
                  {
                    "--share": String(weekday.share),
                    "--order": String(order),
                  } as CSSProperties
                }
              />
            </span>
            <span className={styles["weekdayName"]}>{weekday.name}</span>
            <span className={styles["quiet"]}>{weekday.days}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

export interface WeekdayBarsProps {
  views: readonly SeriesView[];
  selected: number;
}

export function WeekdayBars({
  views,
  selected,
}: WeekdayBarsProps): ReactElement {
  const wording = useWording();
  const headingId = useId();
  return (
    <section className={styles["weekBlock"]} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles["heading"]}>
        {wording.messages.statistics.overview.weekdays}
      </h2>
      {selected > MOST_WEEKDAY_SERIES && (
        <p className={styles["quiet"]}>
          {wording.messages.studioInsights.overview.firstFour(selected)}
        </p>
      )}
      <ul className={styles["weeks"]}>
        {views.map((view) => (
          <WeekOf key={view.key} view={view} />
        ))}
      </ul>
    </section>
  );
}
