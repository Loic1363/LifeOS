import type { ReactElement } from "react";
import styles from "./MiniColumns.module.css";

export interface MiniColumn {
  readonly key: string;
  readonly lit: number;
  readonly current: boolean;
}

export interface MiniColumnsProps {
  columns: readonly MiniColumn[];
  tone: "amount" | "drinks";
}

export const MINI_ROWS = 5;

export function MiniColumns({ columns, tone }: MiniColumnsProps): ReactElement {
  return (
    <span
      className={styles["columns"]}
      data-tone={tone}
      data-part="mini-columns"
      aria-hidden="true"
    >
      {columns.map(({ key, lit, current }) => (
        <span key={key} className={styles["column"]} data-current={current}>
          {Array.from({ length: MINI_ROWS }, (_, row) => (
            <span key={row} className={styles["square"]} data-lit={row < lit} />
          ))}
        </span>
      ))}
    </span>
  );
}
