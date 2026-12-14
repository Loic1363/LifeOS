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

export type HighlightLayout = "inline" | "columns";

export interface HighlightListProps {
  label: string;
  items: readonly HighlightItem[];
  shown?: number;
  layout?: HighlightLayout;
}

export function HighlightList({
  label,
  items,
  shown,
  layout = "inline",
}: HighlightListProps): ReactElement {
  const columns = layout === "columns";
  return (
    <ul className={styles["list"]} aria-label={label} data-layout={layout}>
      {items.map((item, index) => (
        <li
          key={item.key}
          className={styles["row"]}
          data-shown={shown === undefined ? undefined : index < shown}
        >
          <AreaMarker area={item.marker ?? "neutral"} />
          <span className={styles["title"]}>
            {item.title}
            {!columns && item.value !== undefined && (
              <>
                {" "}
                <span className={styles["value"]}>{item.value}</span>
              </>
            )}
          </span>
          {columns && (
            <span className={styles["columnValue"]}>{item.value ?? ""}</span>
          )}
          {item.detail !== undefined && (
            <span className={styles["detail"]}>{item.detail}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
