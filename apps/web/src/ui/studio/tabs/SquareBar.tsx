import { useState, type CSSProperties, type ReactElement } from "react";
import { ChartTooltip } from "../../charts/ChartFrame";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { filledSharesOf } from "./square-stacks";
import styles from "./SquareBar.module.css";

export interface SquareBarBox {
  readonly lead: string;
  readonly value: string;
  readonly detail?: string | undefined;
}

export interface SquareBarProps {
  value: number;
  step: number;
  squares: number;
  mark: MatrixMark;
  reading: string;
  size?: "large" | "regular" | "small";
  box?: SquareBarBox | undefined;
  lit?: number | undefined;
}

export function squareSharesOf(
  value: number,
  step: number,
  squares: number,
  lit: number | undefined,
): readonly number[] {
  return lit === undefined
    ? filledSharesOf(value, step, squares)
    : Array.from({ length: squares }, (_, index) => (index === lit ? 1 : 0));
}

function Squares({
  value,
  step,
  squares,
  mark,
  lit,
}: Pick<
  SquareBarProps,
  "value" | "step" | "squares" | "mark" | "lit"
>): ReactElement {
  return (
    <>
      {squareSharesOf(value, step, squares, lit).map((share, index) => (
        <span key={index} className={styles["square"]}>
          {share > 0 && (
            <span
              className={`${marks["mark"] ?? ""} ${styles["fill"] ?? ""}`}
              data-mark={mark}
              data-part="filled-square"
              style={{ "--share": String(share) } as CSSProperties}
            />
          )}
        </span>
      ))}
    </>
  );
}

export function SquareBar({
  reading,
  size = "regular",
  box,
  ...squares
}: SquareBarProps): ReactElement {
  const [open, setOpen] = useState(false);
  if (box === undefined) {
    return (
      <div
        className={styles["bar"]}
        data-size={size}
        data-part="square-bar"
        role="img"
        aria-label={reading}
      >
        <Squares {...squares} />
      </div>
    );
  }
  const show = (): void => {
    setOpen(true);
  };
  const hide = (): void => {
    setOpen(false);
  };
  return (
    <div className={styles["place"]}>
      <div
        className={styles["bar"]}
        data-size={size}
        data-part="square-bar"
        role="img"
        aria-label={reading}
        tabIndex={0}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        <Squares {...squares} />
      </div>
      {open && (
        <ChartTooltip
          lead={box.lead}
          value={box.value}
          detail={box.detail}
          fitsText
          x={0}
          y={0}
          plotWidth={Number.POSITIVE_INFINITY}
        />
      )}
    </div>
  );
}
