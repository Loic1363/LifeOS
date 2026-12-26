import type { ReactElement, ReactNode } from "react";
import { Boxed, type FigureBox } from "./FigureBox";
import { FigureChips, type FigureChip } from "./FigureChips";
import { InfoTip } from "../InfoTip";
import styles from "./KeyFigure.module.css";
import type { TonedLine, ValueTone } from "./value-tone";

export interface KeyFigureProps {
  label: string;
  value: string;
  unit?: string | undefined;
  chips?: readonly FigureChip[] | undefined;
  note?: string | undefined;
  box?: FigureBox | undefined;
  info?: { readonly label: string; readonly text: string } | undefined;
  tone?: ValueTone | undefined;
  toned?: TonedLine | undefined;
}

export function KeyFigure({
  label,
  value,
  unit,
  chips = [],
  note,
  box,
  info,
  tone,
  toned,
}: KeyFigureProps): ReactElement {
  return (
    <div className={styles["figure"]} data-part="key-figure">
      <dt className={styles["label"]} data-info={info !== undefined}>
        {label}
        {info !== undefined && (
          <InfoTip label={info.label}>{info.text}</InfoTip>
        )}
      </dt>
      <dd className={styles["value"]} data-tone={tone}>
        <Boxed box={box}>
          <span>
            {value}
            {unit !== undefined && (
              <>
                {" "}
                <span className={styles["unit"]}>{unit}</span>
              </>
            )}
          </span>
        </Boxed>
        <FigureChips chips={chips} />
      </dd>
      {note !== undefined && (
        <dd className={styles["note"]} data-part="figure-line">
          {note}
        </dd>
      )}
      {toned !== undefined && (
        <dd className={styles["note"]} data-part="figure-line">
          <span className={styles["toned"]} data-tone={toned.tone}>
            {toned.lead}
          </span>{" "}
          {toned.rest}
        </dd>
      )}
    </div>
  );
}

export function KeyFigures({
  inRow = false,
  rising = false,
  children,
}: {
  inRow?: boolean;
  rising?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <dl
      className={styles["figures"]}
      data-row={inRow}
      data-rising={rising}
      data-part="key-figures"
    >
      {children}
    </dl>
  );
}
