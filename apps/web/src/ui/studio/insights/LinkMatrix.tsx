import type { CSSProperties, ReactElement } from "react";
import styles from "./LinkMatrix.module.css";
import { SeriesName } from "./SeriesName";

export interface LinkMatrixSeries {
  readonly key: string;
  readonly label: string;
  readonly color: string;
}

export interface LinkMatrixDot {
  readonly direction: "together" | "opposite";
  readonly strength: "light" | "clear" | "strong";
  readonly name: string;
}

export interface LinkMatrixCell {
  readonly key: string;
  readonly diagonal: number;
  readonly dot: LinkMatrixDot | null;
}

export interface LinkMatrixKey {
  readonly together: string;
  readonly opposite: string;
  readonly larger: string;
}

export interface LinkMatrixProps {
  label: string;
  rows: readonly LinkMatrixSeries[];
  columns: readonly LinkMatrixSeries[];
  cells: readonly (readonly LinkMatrixCell[])[];
  chosen: string | null;
  legend: LinkMatrixKey;
  onChoose: (key: string) => void;
}

function Cell({
  cell,
  chosen,
  onChoose,
}: {
  cell: LinkMatrixCell;
  chosen: boolean;
  onChoose: (key: string) => void;
}): ReactElement {
  const { dot } = cell;
  return (
    <span className={styles["cell"]} data-part="matrix-cell">
      {dot !== null && (
        <button
          type="button"
          className={styles["pair"]}
          aria-label={dot.name}
          aria-pressed={chosen}
          title={dot.name}
          onClick={() => {
            onChoose(cell.key);
          }}
        >
          <span
            className={styles["dot"]}
            data-direction={dot.direction}
            data-strength={dot.strength}
            data-part="matrix-dot"
            style={{ "--diagonal": String(cell.diagonal) } as CSSProperties}
          />
        </button>
      )}
    </span>
  );
}

export function LinkMatrix({
  label,
  rows,
  columns,
  cells,
  chosen,
  legend,
  onChoose,
}: LinkMatrixProps): ReactElement {
  return (
    <div className={styles["block"]}>
      <div className={styles["scroller"]} data-part="matrix-scroller">
        <div
          className={styles["matrix"]}
          role="group"
          aria-label={label}
          style={{ "--columns": String(columns.length) } as CSSProperties}
        >
          {rows.map((row, rowIndex) => (
            <div key={row.key} className={styles["row"]}>
              <span className={styles["rowName"]}>
                <SeriesName label={row.label} color={row.color} />
              </span>
              {(cells[rowIndex] ?? []).map((cell) => (
                <Cell
                  key={cell.key}
                  cell={cell}
                  chosen={cell.key === chosen}
                  onChoose={onChoose}
                />
              ))}
            </div>
          ))}
          <div className={styles["foot"]} aria-hidden="true">
            <span />
            {columns.map((column) => (
              <span key={column.key} className={styles["columnName"]}>
                <span className={styles["turned"]}>
                  <SeriesName label={column.label} color={column.color} />
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className={styles["legend"]}>
        <span className={styles["key"]}>
          <span className={styles["keyDot"]} data-direction="together" />
          {legend.together}
        </span>
        <span className={styles["key"]}>
          <span className={styles["keyDot"]} data-direction="opposite" />
          {legend.opposite}
        </span>
        <span className={styles["key"]}>{legend.larger}</span>
      </p>
    </div>
  );
}
