import type { ReactElement, ReactNode } from "react";
import { StudioBlock } from "../StudioBlock";
import styles from "./WeightLines.module.css";

export interface WeightLinesProps {
  title: string;
  note?: string | undefined;
  children: ReactNode;
}

export function WeightLines({
  title,
  note,
  children,
}: WeightLinesProps): ReactElement {
  return (
    <StudioBlock title={title}>
      {note !== undefined && (
        <p className={styles["note"]} data-part="figure-line">
          {note}
        </p>
      )}
      <div className={styles["lines"]}>{children}</div>
    </StudioBlock>
  );
}

export interface WeightLineProps {
  value: string;
  words: string;
  children: ReactNode;
}

export function WeightLine({
  value,
  words,
  children,
}: WeightLineProps): ReactElement {
  return (
    <div className={styles["line"]} data-part="weight-line">
      <p className={styles["words"]}>
        <span className={styles["value"]}>{value}</span> {words}
      </p>
      {children}
    </div>
  );
}
