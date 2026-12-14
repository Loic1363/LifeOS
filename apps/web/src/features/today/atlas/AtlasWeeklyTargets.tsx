import { useId, type CSSProperties, type ReactElement } from "react";
import { useWeeklyTargets } from "../../../data";
import { LinkButton, RingGauge, useElementWidth, useTheme } from "../../../ui";
import type { TodayWeekProps } from "../today-frame";
import {
  EDIT_GOALS,
  WEEKLY_TARGETS_TITLE,
  targetColumns,
  weeklyTargetsView,
  type TargetView,
} from "./atlas-targets";
import styles from "./atlas-targets.module.css";

function Target({ target }: { target: TargetView }): ReactElement {
  return (
    <li className={styles["target"]} aria-label={target.name}>
      <RingGauge
        size="sm"
        fraction={target.fraction}
        area={target.area}
        text={target.percent}
      />
      <div className={styles["text"]}>
        <span className={styles["name"]}>{target.name}</span>
        <span className={styles["amount"]}>
          <span className={styles["value"]}>{target.value}</span>
          {target.valueRest !== "" && (
            <span className={styles["rest"]}> {target.valueRest}</span>
          )}
        </span>
        <span className={styles["detail"]} data-tone={target.detailTone}>
          {target.detail}
        </span>
      </div>
    </li>
  );
}

export function AtlasWeeklyTargets({
  isoWeek,
  through,
  today,
  onEditGoals,
}: Omit<TodayWeekProps, "recap">): ReactElement {
  const headingId = useId();
  const [section, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const answer = useWeeklyTargets(isoWeek, through);
  const view = weeklyTargetsView(answer.data, today);
  const columns = targetColumns(width, view.targets.length, sizesPx);
  return (
    <section
      ref={section}
      className={styles["section"]}
      aria-labelledby={headingId}
    >
      <div className={styles["head"]}>
        <h2 id={headingId} className={styles["heading"]}>
          {WEEKLY_TARGETS_TITLE}
        </h2>
        {view.end !== null && <span className={styles["end"]}>{view.end}</span>}
        <span className={styles["action"]}>
          <LinkButton onClick={onEditGoals}>{EDIT_GOALS}</LinkButton>
        </span>
      </div>
      <ul
        className={styles["targets"]}
        aria-label={WEEKLY_TARGETS_TITLE}
        data-columns={columns}
        style={{ "--target-columns": String(columns) } as CSSProperties}
      >
        {view.targets.map((target) => (
          <Target key={target.key} target={target} />
        ))}
      </ul>
    </section>
  );
}
