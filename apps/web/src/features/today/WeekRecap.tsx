import type { ReactElement } from "react";
import { BarChart, LinkButton, ProgressBar, useWording } from "../../ui";
import styles from "./today.module.css";
import type { WeekRecap as WeekRecapView } from "./week-recap";

export interface WeekRecapProps {
  recap: WeekRecapView;
  onEditGoals: () => void;
}

const METRES_PER_KILOMETRE = 1000;
const FIRST_ENTRANCE_ORDER = 4;

export function WeekRecap({
  recap,
  onEditGoals,
}: WeekRecapProps): ReactElement {
  const wording = useWording();
  const { chart } = recap;
  return (
    <section
      className={styles["section"]}
      aria-labelledby="week-recap-label"
      data-surface="plain"
    >
      <div className={styles["recapHead"]}>
        <h2 id="week-recap-label" className={styles["sectionLabel"]}>
          {recap.title}
        </h2>
        {recap.span !== null && (
          <span className={styles["recapSpan"]}>{recap.span}</span>
        )}
        <span className={styles["recapAction"]}>
          <LinkButton onClick={onEditGoals}>
            {wording.messages.today.editGoals}
          </LinkButton>
        </span>
      </div>
      <div className={styles["weekRow"]}>
        <div className={styles["recapBars"]}>
          {recap.bars.map((bar, index) => (
            <ProgressBar
              key={bar.label}
              entranceOrder={index + FIRST_ENTRANCE_ORDER}
              {...bar}
            />
          ))}
        </div>
        <BarChart
          title={chart.title}
          summary={chart.summary}
          bars={chart.bars}
          size="sm"
          emptyMessage={chart.emptyMessage}
          {...(chart.limit === undefined ? {} : { limit: chart.limit })}
          {...(chart.note === undefined ? {} : { note: chart.note })}
          formatTick={(metres) =>
            wording.formats.kilometresParts(metres / METRES_PER_KILOMETRE).value
          }
        />
      </div>
    </section>
  );
}
