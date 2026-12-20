import type { ReactElement } from "react";
import styles from "./NightTooltip.module.css";

export interface NightTooltipProps {
  lead: string;
  value: string;
  note?: string | undefined;
  row: number;
  rows: number;
  rowHeight: number;
}

export function NightTooltip({
  lead,
  value,
  note,
  row,
  rows,
  rowHeight,
}: NightTooltipProps): ReactElement {
  const below = row < rows / 2;
  return (
    <div
      className={styles["place"]}
      data-part="night-tooltip"
      data-side={below ? "below" : "above"}
      style={{ top: (below ? row + 1 : row) * rowHeight }}
      aria-hidden="true"
    >
      <div className={styles["box"]}>
        <span className={styles["lead"]}>{lead}</span>
        <span className={styles["value"]}>{value}</span>
        {note !== undefined && <span className={styles["note"]}>{note}</span>}
      </div>
    </div>
  );
}
