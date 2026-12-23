import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import { useWholeColumns } from "../../charts/use-whole-columns";
import { newestColumns } from "../../charts/whole-columns";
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

const MINI_COLUMN = {
  column: studioTabsSizesPx.mini,
  gap: studioTabsSizesPx.miniGap,
} as const;

export function waveStepOf(column: number, row: number): number {
  return column + row;
}

export function MiniColumns({ columns, tone }: MiniColumnsProps): ReactElement {
  const [room, fitting] = useWholeColumns(MINI_COLUMN);
  const shown = fitting === 0 ? [] : newestColumns(columns, fitting);
  return (
    <span ref={room} className={styles["room"]} aria-hidden="true">
      <span
        className={styles["columns"]}
        data-tone={tone}
        data-part="mini-columns"
      >
        {shown.map(({ key, lit, current }, column) => (
          <span key={key} className={styles["column"]} data-current={current}>
            {Array.from({ length: MINI_ROWS }, (_, row) => (
              <span
                key={row}
                className={styles["square"]}
                data-lit={row < lit}
                data-wave-step={waveStepOf(column, row)}
                style={
                  {
                    "--wave-step": String(waveStepOf(column, row)),
                  } as CSSProperties
                }
              />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
