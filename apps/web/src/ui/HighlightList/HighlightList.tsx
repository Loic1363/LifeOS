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
  shown?: number;
}

export function HighlightList({
  label,
  items,
  shown,
}: HighlightListProps): ReactElement {
  return (
    <ul className={styles["list"]} aria-label={label}>
      {items.map((item, index) => (
        <li
          key={item.key}
          className={styles["row"]}
          data-shown={shown === undefined ? undefined : index < shown}
        >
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
