import type { ReactElement } from "react";
import styles from "./EmptySurface.module.css";

export type EmptySurfaceSize = "sm" | "md" | "lg" | "xl";

export interface EmptySurfaceProps {
  message: string;
  size?: EmptySurfaceSize;
}

export function EmptySurface({
  message,
  size = "md",
}: EmptySurfaceProps): ReactElement {
  return (
    <div className={styles["surface"]} data-size={size}>
      <p className={styles["message"]}>{message}</p>
    </div>
  );
}
