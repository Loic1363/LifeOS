import type { ReactElement } from "react";
import styles from "./StatusChip.module.css";

export type StatusChipTone = "neutral" | "ok" | "warning" | "problem";

export interface StatusChipProps {
  tone?: StatusChipTone;
  children: string;
}

export function StatusChip({
  tone = "neutral",
  children,
}: StatusChipProps): ReactElement {
  return (
    <span className={styles["chip"]} data-tone={tone}>
      {children}
    </span>
  );
}
