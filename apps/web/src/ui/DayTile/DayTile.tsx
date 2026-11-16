import type { ReactElement } from "react";
import type { AreaName } from "../../style";
import styles from "./DayTile.module.css";

export type DayTileLines = "wrap" | "single";

export interface DayTileProps {
  area?: AreaName;
  title: string;
  value?: string;
  detail?: string;
  empty?: string;
  lines?: DayTileLines;
  tooltip?: string;
  openLabel?: string;
  onOpen?: () => void;
}

const NEUTRAL_AREA = "neutral";

export function DayTile({
  area,
  title,
  value,
  detail,
  empty,
  lines = "wrap",
  tooltip,
  openLabel,
  onOpen,
}: DayTileProps): ReactElement {
  const isEmpty = empty !== undefined;
  return (
    <article
      className={styles["tile"]}
      data-area={area ?? NEUTRAL_AREA}
      data-state={isEmpty ? "empty" : "filled"}
      data-lines={lines}
      {...(tooltip === undefined ? {} : { title: tooltip })}
    >
      <h3 className={styles["title"]}>
        {onOpen === undefined ? (
          title
        ) : (
          <button
            type="button"
            className={styles["open"]}
            aria-label={openLabel}
            onClick={onOpen}
          >
            {title}
          </button>
        )}
      </h3>
      {isEmpty && <p className={styles["empty"]}>{empty}</p>}
      {!isEmpty && value !== undefined && (
        <p className={styles["value"]}>{value}</p>
      )}
      {!isEmpty && detail !== undefined && (
        <p className={styles["detail"]}>{detail}</p>
      )}
    </article>
  );
}
