import type { ReactElement, ReactNode } from "react";
import type { MarkerArea } from "../AreaMarker/AreaMarker";
import { type MarkedState, StateMark } from "../StateMark/StateMark";
import styles from "./PlanTile.module.css";

export interface PlanTileProps {
  tone: MarkerArea;
  title: string;
  value: string;
  detail?: string;
  state: MarkedState;
  stateLabel: string;
  flagged?: boolean;
  actions?: ReactNode;
}

export function PlanTile({
  tone,
  title,
  value,
  detail,
  state,
  stateLabel,
  flagged = false,
  actions,
}: PlanTileProps): ReactElement {
  return (
    <article
      className={styles["tile"]}
      data-tone={tone}
      data-state={state}
      data-flagged={flagged}
    >
      <div className={styles["head"]}>
        <StateMark state={state} label={stateLabel} />
        <h3 className={styles["title"]}>{title}</h3>
      </div>
      <p className={styles["value"]}>{value}</p>
      {detail !== undefined && <p className={styles["detail"]}>{detail}</p>}
      {actions !== undefined && (
        <div className={styles["actions"]}>{actions}</div>
      )}
    </article>
  );
}
