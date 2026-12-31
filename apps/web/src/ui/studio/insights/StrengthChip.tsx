import type { ReactElement } from "react";
import styles from "./StrengthChip.module.css";

export type ChipLevel = "light" | "clear" | "strong" | "uncertain";

export interface StrengthChipProps {
  level: ChipLevel;
  label: string;
}

export function StrengthChip({
  level,
  label,
}: StrengthChipProps): ReactElement {
  return (
    <span className={styles["chip"]} data-level={level}>
      {label}
    </span>
  );
}
