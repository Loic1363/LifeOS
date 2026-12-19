import { useId, type CSSProperties, type ReactElement } from "react";
import { useWeeklyTargets } from "../../../data";
import {
  LinkButton,
  RingGauge,
  useElementWidth,
  useTheme,
  useWording,
} from "../../../ui";
import type { TodayWeekProps } from "../today-frame";
import {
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
  const wording = useWording();
  const words = wording.messages.today;
  const headingId = useId();
  const [section, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const answer = useWeeklyTargets(isoWeek, through);
  const view = weeklyTargetsView(answer.data, today, wording);
  const columns = targetColumns(width, view.targets.length, sizesPx);
  return (
    <section
      ref={section}
      className={styles["section"]}
      aria-labelledby={headingId}
    >
      <div className={styles["head"]}>
        <h2 id={headingId} className={styles["heading"]}>
          {words.targets.title}
        </h2>
        {view.end !== null && <span className={styles["end"]}>{view.end}</span>}
        <span className={styles["action"]}>
          <LinkButton onClick={onEditGoals}>{words.editGoals}</LinkButton>
        </span>
      </div>
      <ul
        className={styles["targets"]}
        aria-label={words.targets.title}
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
