import type { ReactElement, ReactNode } from "react";
import { FigureChips, type FigureChip } from "./FigureChips";
import styles from "./KeyFigure.module.css";

export interface KeyFigureProps {
  label: string;
  value: string;
  unit?: string | undefined;
  chips?: readonly FigureChip[] | undefined;
  note?: string | undefined;
}

export function KeyFigure({
  label,
  value,
  unit,
  chips = [],
  note,
}: KeyFigureProps): ReactElement {
  return (
    <div className={styles["figure"]} data-part="key-figure">
      <dt className={styles["label"]}>{label}</dt>
      <dd className={styles["value"]}>
        <span>
          {value}
          {unit !== undefined && (
            <>
              {" "}
              <span className={styles["unit"]}>{unit}</span>
            </>
          )}
        </span>
        <FigureChips chips={chips} />
      </dd>
      {note !== undefined && (
        <dd className={styles["note"]} data-part="figure-line">
          {note}
        </dd>
      )}
    </div>
  );
}

export function KeyFigures({
  inRow = false,
  children,
}: {
  inRow?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <dl className={styles["figures"]} data-row={inRow} data-part="key-figures">
      {children}
    </dl>
  );
}
