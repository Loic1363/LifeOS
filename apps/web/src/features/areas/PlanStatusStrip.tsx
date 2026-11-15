import { useId, type ReactElement } from "react";
import { LinkButton } from "../../ui";
import styles from "./areas.module.css";
import type { BodyStatus } from "./body-view";

export interface PlanStatusStripProps {
  status: BodyStatus;
  onEditGoals: () => void;
}

export function PlanStatusStrip({
  status,
  onEditGoals,
}: PlanStatusStripProps): ReactElement {
  const labelId = useId();
  return (
    <section className={styles["strip"]} aria-labelledby={labelId}>
      <dl className={styles["stripCells"]}>
        <div className={styles["stripCell"]}>
          <dt id={labelId} className={styles["stripLabel"]}>
            Status
          </dt>
          <dd
            className={styles["stripHeadline"]}
            data-tone={status.headlineTone}
          >
            {status.headline}
          </dd>
          {status.needsGoals && (
            <dd className={styles["stripAction"]}>
              <LinkButton onClick={onEditGoals}>Set a weight plan</LinkButton>
            </dd>
          )}
        </div>
        {status.rows.map((row) => (
          <div key={row.label} className={styles["stripCell"]}>
            <dt className={styles["stripLabel"]}>{row.label}</dt>
            <dd className={styles["stripValue"]}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
