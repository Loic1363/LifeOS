import type { CSSProperties, ReactElement } from "react";
import styles from "./SeriesName.module.css";

export interface SeriesNameProps {
  label: string;
  color: string;
  emphasis?: "plain" | "strong";
}

export function SeriesName({
  label,
  color,
  emphasis = "plain",
}: SeriesNameProps): ReactElement {
  return (
    <span className={styles["name"]} data-emphasis={emphasis}>
      <SeriesDot color={color} />
      {label}
    </span>
  );
}

export function SeriesDot({ color }: { color: string }): ReactElement {
  return (
    <span
      className={styles["dot"]}
      aria-hidden="true"
      style={{ "--tone": color } as CSSProperties}
    />
  );
}
