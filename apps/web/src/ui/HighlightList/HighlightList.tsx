import type { ReactElement } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import styles from "./HighlightList.module.css";

export interface HighlightItem {
  key: string;
  marker?: MarkerArea;
  title: string;
  value?: string;
  detail?: string;
}

export interface HighlightListProps {
  label: string;
  items: readonly HighlightItem[];
}

export function HighlightList({
  label,
  items,
}: HighlightListProps): ReactElement {
  return (
    <ul className={styles["list"]} aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className={styles["row"]}>
          <AreaMarker area={item.marker ?? "neutral"} />
          <span className={styles["title"]}>
            {item.title}
            {item.value !== undefined && (
              <>
                {" "}
                <span className={styles["value"]}>{item.value}</span>
              </>
            )}
          </span>
          {item.detail !== undefined && (
            <span className={styles["detail"]}>{item.detail}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
