import { useId, type CSSProperties, type ReactElement } from "react";
import type { TimelineRow } from "./timeline-model";
import styles from "./TimelineRows.module.css";

export interface TimelineRowsProps {
  title: string;
  rows: readonly TimelineRow[];
}

export function TimelineRows({ title, rows }: TimelineRowsProps): ReactElement {
  const titleId = useId();
  return (
    <section className={styles["timeline"]} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles["title"]}>
        {title}
      </h2>
      <ol className={styles["rows"]} data-part="timeline">
        {rows.map((row, order) => (
          <li
            key={row.key}
            className={styles["row"]}
            data-kind={row.kind}
            data-part="timeline-row"
            style={{ "--order": String(order) } as CSSProperties}
          >
            <span className={styles["dot"]} aria-hidden="true" />
            <span className={styles["words"]}>
              <span className={styles["label"]}>{row.label}</span>
              <span className={styles["date"]}>{row.date}</span>
            </span>
            <span className={styles["value"]}>{row.value}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
