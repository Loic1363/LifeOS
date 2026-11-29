import type { ReactElement } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import styles from "./AreaChip.module.css";

export interface AreaChipProps {
  area: MarkerArea;
  label: string;
  squareOnlyWhenNarrow?: boolean;
}

export function AreaChip({
  area,
  label,
  squareOnlyWhenNarrow = false,
}: AreaChipProps): ReactElement {
  return (
    <span
      className={styles["chip"]}
      data-area={area}
      data-narrow={squareOnlyWhenNarrow ? "square" : "full"}
    >
      <AreaMarker area={area} />
      <span className={styles["label"]}>{label}</span>
    </span>
  );
}
