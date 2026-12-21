import { ArrowDownIcon } from "@solar-icons/react/linear/arrow-down";
import { ArrowUpIcon } from "@solar-icons/react/linear/arrow-up";
import type { ReactElement, ReactNode } from "react";
import { Icon } from "../../Icon/Icon";
import styles from "./KeyFigure.module.css";

export type ChipTone = "coral" | "green" | "neutral";

export interface FigureChip {
  readonly text: string;
  readonly tone: ChipTone;
  readonly direction?: "up" | "down" | undefined;
}

export interface KeyFigureProps {
  label: string;
  value: string;
  unit?: string | undefined;
  chip?: FigureChip | undefined;
  note?: string | undefined;
}

const ARROWS = { up: ArrowUpIcon, down: ArrowDownIcon } as const;

export function KeyFigure({
  label,
  value,
  unit,
  chip,
  note,
}: KeyFigureProps): ReactElement {
  return (
    <div className={styles["figure"]} data-part="key-figure">
      <dt className={styles["label"]}>{label}</dt>
      <dd className={styles["value"]}>
        {value}
        {unit !== undefined && (
          <>
            {" "}
            <span className={styles["unit"]}>{unit}</span>
          </>
        )}
      </dd>
      {chip !== undefined && (
        <dd className={styles["chip"]} data-tone={chip.tone}>
          {chip.direction !== undefined && (
            <Icon glyph={ARROWS[chip.direction]} size="sm" />
          )}
          {chip.text}
        </dd>
      )}
      {note !== undefined && <dd className={styles["note"]}>{note}</dd>}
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
    <dl className={styles["figures"]} data-row={inRow}>
      {children}
    </dl>
  );
}
