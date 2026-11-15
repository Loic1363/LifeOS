import type { ReactElement } from "react";
import styles from "./RecordList.module.css";

export interface RecordListItem {
  key: string;
  lead: string;
  title: string;
  detail?: string;
}

export interface RecordListProps {
  label: string;
  items: readonly RecordListItem[];
}

export function RecordList({ label, items }: RecordListProps): ReactElement {
  return (
    <ul className={styles["list"]} aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className={styles["row"]}>
          <span className={styles["lead"]}>{item.lead}</span>
          <span className={styles["title"]}>{item.title}</span>
          {item.detail !== undefined && (
            <span className={styles["detail"]}>{item.detail}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
